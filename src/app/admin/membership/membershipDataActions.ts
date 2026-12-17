"use server";

import { cookies } from "next/headers";
import { membershipAdminRole } from "@/lib/memberships/adminCookie";
import type { MemberProfile, MembershipPayment, MembershipRecord } from "@/lib/memberships/types";
import {
  decryptPiiField,
  persistMemberAddress,
  persistMemberEmail,
  persistMemberPhone,
} from "@/lib/memberships/piiCrypto";
import { surnameFromFullName } from "@/lib/memberships/surname";
import { membershipLinkDecision, type PaymentKind } from "@/lib/memberships/sumupPayment";
import { confirmMembershipPayment } from "@/lib/memberships/confirmPaidIntent";
import { getSupabaseServiceRole } from "@/lib/supabase/service";

const MEMBERS = "membership_members";
const PAYMENTS = "membership_records";
const INTENTS = "membership_payment_intents";

export type WebsiteMembershipSubmission = {
  id: string;
  fullName: string;
  nickname: string | null;
  email: string | null;
  phone: string | null;
  kind: "membership" | "donation" | "membership_donation";
  membershipYear: number | null;
  membershipAmountGbp: number | null;
  donationAmountGbp: number | null;
  totalGbp: number | null;
  paymentStatus: string;
  paidAt: string | null;
  transactionCode: string | null;
  message: string | null;
  createdAt: string;
  confirmByEmail: boolean;
  emailDeliveryStatus: string;
  manualReconciliation: string | null;
  manualReconciliationNote: string | null;
  linkedMemberId: string | null;
  sumupCheckoutId: string | null;
};

const INTENT_COLUMNS_FULL =
  "id,full_name,nickname,email,phone,kind,amount_gbp,donation_amount_gbp,membership_year,payment_status,paid_at,sumup_transaction_code,sumup_checkout_id,message,created_at,confirm_by_email,email_delivery_status,manual_reconciliation,manual_reconciliation_note,linked_member_id";
const INTENT_COLUMNS_LEGACY =
  "id,full_name,nickname,email,phone,kind,membership_year,payment_status,message,created_at";

type IntentListRow = {
  id: string;
  full_name: string;
  nickname: string | null;
  email: string | null;
  phone: string | null;
  kind: string;
  amount_gbp?: number | string | null;
  donation_amount_gbp?: number | string | null;
  membership_year: number | null;
  payment_status: string | null;
  paid_at?: string | null;
  sumup_transaction_code?: string | null;
  sumup_checkout_id?: string | null;
  message: string | null;
  created_at: string;
  confirm_by_email?: boolean | null;
  email_delivery_status?: string | null;
  manual_reconciliation?: string | null;
  manual_reconciliation_note?: string | null;
  linked_member_id?: string | null;
};

function moneyOrNull(value: number | string | null | undefined): number | null {
  if (value == null || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function rowToSubmission(row: IntentListRow): WebsiteMembershipSubmission {
  const kind: WebsiteMembershipSubmission["kind"] =
    row.kind === "donation"
      ? "donation"
      : row.kind === "membership_donation"
        ? "membership_donation"
        : "membership";
  const total = moneyOrNull(row.amount_gbp);
  const donation = moneyOrNull(row.donation_amount_gbp);
  const membership =
    total == null
      ? null
      : kind === "donation"
        ? 0
        : kind === "membership_donation"
          ? Math.round((total - (donation ?? 0)) * 100) / 100
          : total;
  return {
    id: row.id,
    fullName: row.full_name,
    nickname: row.nickname?.trim() ? row.nickname : null,
    email: row.email,
    phone: row.phone,
    kind,
    membershipYear: typeof row.membership_year === "number" ? row.membership_year : null,
    membershipAmountGbp: membership,
    donationAmountGbp: kind === "membership" ? 0 : donation,
    totalGbp: total,
    paymentStatus: row.payment_status ?? "pending",
    paidAt: row.paid_at ?? null,
    transactionCode: row.sumup_transaction_code ?? null,
    message: row.message?.trim() ? row.message.trim() : null,
    createdAt: row.created_at,
    confirmByEmail: row.confirm_by_email === true,
    emailDeliveryStatus: row.email_delivery_status ?? "not_requested",
    manualReconciliation: row.manual_reconciliation ?? null,
    manualReconciliationNote: row.manual_reconciliation_note ?? null,
    linkedMemberId: row.linked_member_id ?? null,
    sumupCheckoutId: row.sumup_checkout_id ?? null,
  };
}

async function loadIntentRows(sb: NonNullable<ReturnType<typeof getSupabaseServiceRole>>) {
  const full = await sb
    .from(INTENTS)
    .select(INTENT_COLUMNS_FULL)
    .order("created_at", { ascending: false })
    .limit(1000);
  if (!full.error) return full;
  if (!/column|schema cache/i.test(full.error.message)) return full;
  return sb
    .from(INTENTS)
    .select(INTENT_COLUMNS_LEGACY)
    .order("created_at", { ascending: false })
    .limit(1000);
}

type MemberRow = {
  id: string;
  full_name: string;
  surname: string;
  address_line1: string;
  address_line2: string;
  city: string;
  postcode: string;
  email: string | null;
  phone: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

type PaymentRow = {
  id: string;
  member_id: string;
  paid_on: string;
  membership_year: number;
  member_entry_kind: MembershipPayment["memberEntryKind"];
  payment_method: MembershipPayment["paymentMethod"];
  membership_amount_gbp: string;
  donation_amount_gbp: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

async function assertMembershipRead() {
  const jar = await cookies();
  const role = membershipAdminRole(jar);
  if (!role) throw new Error("Not signed in to memberships admin.");
}

async function assertMembershipEdit() {
  const jar = await cookies();
  const role = membershipAdminRole(jar);
  if (role !== "edit") throw new Error("View-only session cannot change records.");
}

/** PostgREST errors when `membership_members` predates postal columns — point operators at the fix migration. */
function throwMembershipSupabaseError(error: { message: string }): never {
  const msg = error.message;
  const lower = msg.toLowerCase();
  const postalMissing =
    lower.includes("address_line1") ||
    lower.includes("address_line2") ||
    (lower.includes("postcode") && lower.includes("does not exist")) ||
    (lower.includes("city") && lower.includes("membership_members") && lower.includes("column"));
  const cacheStale =
    lower.includes("schema cache") && lower.includes("membership_members");
  if (postalMissing || cacheStale) {
    throw new Error(
      `${msg} — Add postal columns: Supabase Dashboard → SQL → run the file supabase/migrations/20260421180000_membership_address_parts.sql from this repo, then reload (wait ~1 min if the API schema cache lags).`,
    );
  }
  throw new Error(msg);
}

function rowToMember(row: MemberRow): MemberProfile {
  return {
    id: row.id,
    fullName: row.full_name,
    surname: row.surname,
    addressLine1: decryptPiiField(row.address_line1),
    addressLine2: decryptPiiField(row.address_line2),
    city: decryptPiiField(row.city),
    postcode: decryptPiiField(row.postcode),
    email: row.email === null ? null : decryptPiiField(row.email),
    phone: decryptPiiField(row.phone),
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function rowToPayment(row: PaymentRow): MembershipPayment {
  return {
    id: row.id,
    memberId: row.member_id,
    paidOn: row.paid_on,
    membershipYear: row.membership_year,
    memberEntryKind: row.member_entry_kind,
    paymentMethod: row.payment_method,
    membershipAmountGbp: Number(row.membership_amount_gbp),
    donationAmountGbp: Number(row.donation_amount_gbp),
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function loadMembershipLedgerAction(): Promise<
  | {
      ok: true;
      members: MemberProfile[];
      payments: MembershipPayment[];
      submissions: WebsiteMembershipSubmission[];
    }
  | { ok: false; message: string }
> {
  try {
    const jar = await cookies();
    if (!membershipAdminRole(jar)) {
      return {
        ok: false,
        message: "The sign-in did not reach the membership list. Log out, then sign in again.",
      };
    }
    const sb = getSupabaseServiceRole();
    if (!sb) {
      return { ok: false, message: "Supabase is not configured on the server." };
    }
    const [membersResult, paymentsResult, submissionsResult] = await Promise.all([
      sb
        .from(MEMBERS)
        .select(
          "id,full_name,surname,address_line1,address_line2,city,postcode,email,phone,notes,created_at,updated_at",
        )
        .order("surname", { ascending: true })
        .order("full_name", { ascending: true }),
      sb
        .from(PAYMENTS)
        .select(
          "id,member_id,paid_on,membership_year,member_entry_kind,payment_method,membership_amount_gbp,donation_amount_gbp,notes,created_at,updated_at",
        )
        .order("paid_on", { ascending: false }),
      loadIntentRows(sb),
    ]);
    if (membersResult.error) {
      return { ok: false, message: membersResult.error.message };
    }
    if (paymentsResult.error) {
      return { ok: false, message: paymentsResult.error.message };
    }
    if (submissionsResult.error) {
      return { ok: false, message: submissionsResult.error.message };
    }
    return {
      ok: true,
      members: ((membersResult.data as MemberRow[] | null) ?? []).map(rowToMember),
      payments: ((paymentsResult.data as PaymentRow[] | null) ?? []).map(rowToPayment),
      submissions: ((submissionsResult.data as IntentListRow[] | null) ?? []).map(rowToSubmission),
    };
  } catch (e) {
    return {
      ok: false,
      message: e instanceof Error ? e.message : "Could not load memberships.",
    };
  }
}

export async function listMembershipMembersAction(): Promise<MemberProfile[]> {
  await assertMembershipRead();
  const sb = getSupabaseServiceRole();
  if (!sb) return [];

  const { data, error } = await sb
    .from(MEMBERS)
    .select(
      "id,full_name,surname,address_line1,address_line2,city,postcode,email,phone,notes,created_at,updated_at",
    )
    .order("surname", { ascending: true })
    .order("full_name", { ascending: true });

  if (error) throwMembershipSupabaseError(error);
  return ((data as MemberRow[] | null) ?? []).map(rowToMember);
}

export async function listMembershipPaymentsAllAction(): Promise<MembershipPayment[]> {
  await assertMembershipRead();
  const sb = getSupabaseServiceRole();
  if (!sb) return [];

  const { data, error } = await sb
    .from(PAYMENTS)
    .select(
      "id,member_id,paid_on,membership_year,member_entry_kind,payment_method,membership_amount_gbp,donation_amount_gbp,notes,created_at,updated_at",
    )
    .order("paid_on", { ascending: false });

  if (error) throw new Error(error.message);
  return ((data as PaymentRow[] | null) ?? []).map(rowToPayment);
}

export async function listMembershipPaymentsForMemberAction(
  memberId: string,
): Promise<MembershipPayment[]> {
  await assertMembershipRead();
  const sb = getSupabaseServiceRole();
  if (!sb) return [];

  const { data, error } = await sb
    .from(PAYMENTS)
    .select(
      "id,member_id,paid_on,membership_year,member_entry_kind,payment_method,membership_amount_gbp,donation_amount_gbp,notes,created_at,updated_at",
    )
    .eq("member_id", memberId)
    .order("paid_on", { ascending: false });

  if (error) throw new Error(error.message);
  return ((data as PaymentRow[] | null) ?? []).map(rowToPayment);
}

export type NewMemberInput = {
  fullName: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  postcode: string;
  email: string | null;
  phone: string;
  notes: string | null;
};

export async function createMembershipMemberAction(input: NewMemberInput): Promise<string> {
  await assertMembershipEdit();
  const sb = getSupabaseServiceRole();
  if (!sb) throw new Error("Membership syncing is not configured on the server.");
  const now = new Date().toISOString();
  const { data, error } = await sb
    .from(MEMBERS)
    .insert({
      full_name: input.fullName.trim(),
      address_line1: persistMemberAddress(input.addressLine1),
      address_line2: persistMemberAddress(input.addressLine2),
      city: persistMemberAddress(input.city),
      postcode: persistMemberAddress(input.postcode),
      email: persistMemberEmail(input.email),
      phone: persistMemberPhone(input.phone),
      notes: input.notes?.trim() ? input.notes.trim() : null,
      created_at: now,
      updated_at: now,
    })
    .select("id")
    .single();
  if (error) throwMembershipSupabaseError(error);
  return (data as { id: string }).id;
}

export async function updateMembershipMemberAction(m: MemberProfile): Promise<void> {
  await assertMembershipEdit();
  const sb = getSupabaseServiceRole();
  if (!sb) throw new Error("Membership syncing is not configured on the server.");
  const now = new Date().toISOString();
  const { error } = await sb
    .from(MEMBERS)
    .update({
      full_name: m.fullName.trim(),
      address_line1: persistMemberAddress(m.addressLine1),
      address_line2: persistMemberAddress(m.addressLine2),
      city: persistMemberAddress(m.city),
      postcode: persistMemberAddress(m.postcode),
      email: persistMemberEmail(m.email),
      phone: persistMemberPhone(m.phone),
      notes: m.notes?.trim() ? m.notes.trim() : null,
      updated_at: now,
    })
    .eq("id", m.id);
  if (error) throwMembershipSupabaseError(error);
}

export async function deleteMembershipMemberAction(memberId: string): Promise<void> {
  await assertMembershipEdit();
  const sb = getSupabaseServiceRole();
  if (!sb) throw new Error("Membership syncing is not configured on the server.");
  const { error } = await sb.from(MEMBERS).delete().eq("id", memberId);
  if (error) throwMembershipSupabaseError(error);
}

export async function upsertMembershipPaymentAction(p: MembershipPayment): Promise<void> {
  await assertMembershipEdit();
  const sb = getSupabaseServiceRole();
  if (!sb) throw new Error("Membership syncing is not configured on the server.");
  const row = {
    id: p.id,
    member_id: p.memberId,
    paid_on: p.paidOn,
    membership_year: p.membershipYear,
    member_entry_kind: p.memberEntryKind,
    payment_method: p.paymentMethod,
    membership_amount_gbp: p.membershipAmountGbp,
    donation_amount_gbp: p.donationAmountGbp,
    notes: p.notes,
    created_at: p.createdAt,
    updated_at: p.updatedAt,
  };
  const { error } = await sb.from(PAYMENTS).upsert(row, { onConflict: "id" });
  if (error) throw new Error(error.message);
}

export async function deleteMembershipPaymentAction(id: string): Promise<void> {
  await assertMembershipEdit();
  const sb = getSupabaseServiceRole();
  if (!sb) throw new Error("Membership syncing is not configured on the server.");
  const { error } = await sb.from(PAYMENTS).delete().eq("id", id);
  if (error) throw new Error(error.message);
}

/** Joined flat rows for CSV download. */
export async function listMembershipFlatExportAction(): Promise<MembershipRecord[]> {
  await assertMembershipRead();
  const sb = getSupabaseServiceRole();
  if (!sb) return [];

  const { data, error } = await sb.from(PAYMENTS).select(`
    id,
    paid_on,
    membership_year,
    member_entry_kind,
    payment_method,
    membership_amount_gbp,
    donation_amount_gbp,
    notes,
    created_at,
    updated_at,
    member_id,
    membership_members ( full_name, address_line1, address_line2, city, postcode, email, phone )
  `);
  if (error) throwMembershipSupabaseError(error);

  type JoinRow = PaymentRow & {
    membership_members:
      | {
          full_name: string;
          address_line1: string;
          address_line2: string;
          city: string;
          postcode: string;
          email: string | null;
          phone: string;
        }
      | {
          full_name: string;
          address_line1: string;
          address_line2: string;
          city: string;
          postcode: string;
          email: string | null;
          phone: string;
        }[]
      | null;
  };

  const rows = (data as unknown as JoinRow[] | null) ?? [];
  return rows.map((r) => {
    const raw = r.membership_members;
    const mm = Array.isArray(raw) ? raw[0] : raw;
    if (!mm) {
      throw new Error("Payment row missing member join — check foreign key and migration.");
    }
    return {
      id: r.id,
      memberId: r.member_id,
      fullName: mm.full_name,
      addressLine1: decryptPiiField(mm.address_line1),
      addressLine2: decryptPiiField(mm.address_line2),
      city: decryptPiiField(mm.city),
      postcode: decryptPiiField(mm.postcode),
      email: mm.email === null ? null : decryptPiiField(mm.email),
      phone: decryptPiiField(mm.phone),
      paidOn: r.paid_on,
      membershipYear: r.membership_year,
      memberEntryKind: r.member_entry_kind,
      paymentMethod: r.payment_method,
      membershipAmountGbp: Number(r.membership_amount_gbp),
      donationAmountGbp: Number(r.donation_amount_gbp),
      notes: r.notes,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  });
}

function digits(phone: string) {
  return phone.replace(/\D/g, "");
}

function findMemberForImportRow(members: MemberProfile[], r: MembershipRecord): MemberProfile | null {
  const d = digits(r.phone);
  if (d.length >= 6) {
    const hit = members.find((m) => digits(m.phone) === d);
    if (hit) return hit;
  }
  const exact = members.find((m) => m.phone.trim() === r.phone.trim());
  if (exact) return exact;
  return members.find(
    (m) => m.fullName.trim().toLowerCase() === r.fullName.trim().toLowerCase() && d.length < 6,
  ) ?? null;
}

/** Import many flat CSV rows (match member by phone / name; upsert payments). */
export async function importMembershipFlatRowsAction(rows: MembershipRecord[]): Promise<void> {
  await assertMembershipEdit();
  const sb = getSupabaseServiceRole();
  if (!sb) throw new Error("Membership syncing is not configured on the server.");
  if (rows.length === 0) return;

  let members = await listMembershipMembersAction();

  for (const r of rows) {
    const now = new Date().toISOString();
    let m = findMemberForImportRow(members, r);
    if (!m) {
      const id = await createMembershipMemberAction({
        fullName: r.fullName,
        addressLine1: r.addressLine1,
        addressLine2: r.addressLine2,
        city: r.city,
        postcode: r.postcode,
        email: r.email,
        phone: r.phone,
        notes: null,
      });
      m = {
        id,
        fullName: r.fullName.trim(),
        surname: surnameFromFullName(r.fullName),
        addressLine1: r.addressLine1.trim(),
        addressLine2: r.addressLine2.trim(),
        city: r.city.trim(),
        postcode: r.postcode.trim(),
        email: r.email,
        phone: r.phone.trim(),
        notes: null,
        createdAt: now,
        updatedAt: now,
      };
      members = [...members, m];
    } else {
      await updateMembershipMemberAction({
        ...m,
        fullName: r.fullName,
        addressLine1: r.addressLine1,
        addressLine2: r.addressLine2,
        city: r.city,
        postcode: r.postcode,
        email: r.email,
        phone: r.phone,
      });
      const mid = m.id;
      const updated: MemberProfile = {
        ...m,
        fullName: r.fullName.trim(),
        addressLine1: r.addressLine1.trim(),
        addressLine2: r.addressLine2.trim(),
        city: r.city.trim(),
        postcode: r.postcode.trim(),
        email: r.email,
        phone: r.phone.trim(),
        surname: surnameFromFullName(r.fullName),
        updatedAt: now,
      };
      members = members.map((x) => (x.id === mid ? updated : x));
      m = updated;
    }

    await upsertMembershipPaymentAction({
      id: r.id,
      memberId: m.id,
      paidOn: r.paidOn,
      membershipYear: r.membershipYear,
      memberEntryKind: r.memberEntryKind,
      paymentMethod: r.paymentMethod,
      membershipAmountGbp: r.membershipAmountGbp,
      donationAmountGbp: r.donationAmountGbp,
      notes: r.notes,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    });
  }
}

async function writePaymentAudit(intentId: string, action: string, detail: string) {
  const sb = getSupabaseServiceRole();
  if (!sb) return;
  const { error } = await sb.from("membership_payment_audit").insert({
    intent_id: intentId,
    action,
    detail,
    actor: "admin",
  });
  if (error && !/membership_payment_audit|schema cache/i.test(error.message)) {
    throw new Error(error.message);
  }
}

export async function recheckWebsitePaymentAction(intentId: string): Promise<{ ok: true; message: string } | { ok: false; message: string }> {
  try {
    await assertMembershipEdit();
    const result = await confirmMembershipPayment({ intentId });
    if (result.retry) return { ok: false, message: "SumUp could not be checked just now. Try again." };
    if (result.state === "missing") return { ok: false, message: "That payment could not be found." };
    await writePaymentAudit(intentId, "admin_recheck", `SumUp status: ${result.state}`);
    return { ok: true, message: `SumUp status: ${result.state}.` };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Could not check SumUp." };
  }
}

export async function manuallyReconcileWebsitePaymentAction(input: {
  intentId: string;
  outcome: "paid_outside_checkout" | "not_paid" | "duplicate";
  note: string;
  transactionCode: string;
}): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    await assertMembershipEdit();
    const sb = getSupabaseServiceRole();
    if (!sb) return { ok: false, message: "Supabase is not configured." };
    const note = input.note.trim();
    if (!note) return { ok: false, message: "Add a short note for the audit trail." };
    const { data, error } = await sb
      .from(INTENTS)
      .update({
        manual_reconciliation: input.outcome,
        manual_reconciliation_note: note,
        manual_reconciled_at: new Date().toISOString(),
        sumup_transaction_code: input.transactionCode.trim() || null,
      })
      .eq("id", input.intentId)
      .eq("payment_status", "link_only")
      .select("id");
    if (error) return { ok: false, message: error.message };
    if (!data?.length) {
      return { ok: false, message: "Only an old payment-link submission can be reconciled this way." };
    }
    await writePaymentAudit(
      input.intentId,
      "manual_reconcile",
      `${input.outcome}. ${note}`,
    );
    return { ok: true };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Could not save the reconciliation." };
  }
}

export async function linkWebsitePaymentToMemberAction(input: {
  intentId: string;
  memberId: string;
}): Promise<{ ok: true; message: string } | { ok: false; message: string }> {
  try {
    await assertMembershipEdit();
    const sb = getSupabaseServiceRole();
    if (!sb) return { ok: false, message: "Supabase is not configured." };
    const { data, error } = await sb
      .from(INTENTS)
      .select(
        "id,kind,payment_status,manual_reconciliation,membership_year,amount_gbp,donation_amount_gbp,paid_at,sumup_transaction_code,linked_member_id",
      )
      .eq("id", input.intentId)
      .maybeSingle();
    if (error || !data) return { ok: false, message: error?.message ?? "Payment not found." };
    const row = data as {
      id: string;
      kind: string;
      payment_status: string;
      manual_reconciliation: string | null;
      membership_year: number | null;
      amount_gbp: number | null;
      donation_amount_gbp: number | null;
      paid_at: string | null;
      sumup_transaction_code: string | null;
      linked_member_id: string | null;
    };
    if (!/^[0-9a-f-]{36}$/i.test(input.memberId)) {
      return { ok: false, message: "Choose a saved member." };
    }
    if (row.linked_member_id && row.linked_member_id !== input.memberId) {
      return { ok: false, message: "This payment is already linked to another member." };
    }
    const kind: PaymentKind =
      row.kind === "donation" || row.kind === "membership_donation" ? row.kind : "membership";
    const year = row.membership_year;
    const existing = year
      ? await sb
          .from(PAYMENTS)
          .select("id")
          .eq("member_id", input.memberId)
          .eq("membership_year", year)
      : { data: [], error: null };
    if (existing.error) return { ok: false, message: existing.error.message };
    const decision = membershipLinkDecision({
      kind,
      paymentStatus: row.payment_status,
      manualReconciliation: row.manual_reconciliation,
      alreadyPaidForYear: (existing.data ?? []).length > 0,
    });
    if (!decision.link) return { ok: false, message: decision.reason };

    const claimed = await sb
      .from(INTENTS)
      .update({ linked_member_id: input.memberId })
      .eq("id", row.id)
      .or(`linked_member_id.is.null,linked_member_id.eq.${input.memberId}`)
      .select("id");
    if (claimed.error) return { ok: false, message: claimed.error.message };
    if (!claimed.data?.length) {
      return { ok: false, message: "This payment is already linked to another member." };
    }

    if (decision.createPayment && year) {
      const total = Number(row.amount_gbp ?? 0);
      const donation = kind === "membership_donation" ? Number(row.donation_amount_gbp ?? 0) : 0;
      const membership = Math.round((total - donation) * 100) / 100;
      const now = new Date().toISOString();
      const paidOn = (row.paid_at ?? now).slice(0, 10);
      const { error: payError } = await sb.from(PAYMENTS).upsert(
        {
          id: `webpay-${row.id}`,
          member_id: input.memberId,
          paid_on: paidOn,
          membership_year: year,
          member_entry_kind: (existing.data ?? []).length > 0 ? "yearly_renewal" : "new_member",
          payment_method: "other",
          membership_amount_gbp: membership,
          donation_amount_gbp: donation,
          notes: `Website payment ${row.id}. SumUp ${row.sumup_transaction_code ?? "not recorded"}.`,
          created_at: now,
          updated_at: now,
        },
        { onConflict: "id" },
      );
      if (payError) return { ok: false, message: payError.message };
    }

    await writePaymentAudit(row.id, "link_member", decision.reason);
    return { ok: true, message: decision.reason };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Could not link this payment." };
  }
}
