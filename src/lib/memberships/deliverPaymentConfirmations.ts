import { randomUUID } from "node:crypto";
import { isContactEmailConfigured } from "@/lib/contact/sendContactEmail";
import { sendMembershipPaymentConfirmationEmail } from "@/lib/memberships/paymentConfirmationEmail";
import { getSupabaseServiceRole } from "@/lib/supabase/service";
import {
  DELIVERY_CLAIM_LEASE_MS,
  nextDeliveryAction,
  type DeliveryStatus,
} from "@/lib/memberships/sumupPayment";

const TABLE = "membership_payment_intents";

type ChannelColumns = {
  status: "email_delivery_status";
  attemptId: "email_attempt_id";
  attemptedAt: "email_attempted_at";
  dispatchStartedAt: "email_dispatch_started_at";
  acceptedAt: "email_accepted_at";
  sentAt: "email_sent_at";
};

const EMAIL: ChannelColumns = {
  status: "email_delivery_status",
  attemptId: "email_attempt_id",
  attemptedAt: "email_attempted_at",
  dispatchStartedAt: "email_dispatch_started_at",
  acceptedAt: "email_accepted_at",
  sentAt: "email_sent_at",
};

type DeliveryRow = {
  id: string;
  full_name: string;
  email: string | null;
  kind: string;
  amount_gbp: number | null;
  donation_amount_gbp: number | null;
  membership_year: number | null;
  payment_status: string;
  confirm_by_email: boolean | null;
  email_delivery_status: DeliveryStatus | null;
  email_attempt_id: string | null;
  email_attempted_at: string | null;
  email_dispatch_started_at: string | null;
  email_accepted_at: string | null;
};

/**
 * Send the confirmations the customer asked for.
 * Call this only after SumUp verification has already marked the payment paid.
 * Every update below names delivery columns only, so a retry cannot change payment_status.
 */
export async function deliverPaymentConfirmations(intentId: string): Promise<void> {
  const sb = getSupabaseServiceRole();
  if (!sb) return;
  const { data, error } = await sb
    .from(TABLE)
    .select(
      "id,full_name,email,kind,amount_gbp,donation_amount_gbp,membership_year,payment_status,confirm_by_email,email_delivery_status,email_attempt_id,email_attempted_at,email_dispatch_started_at,email_accepted_at",
    )
    .eq("id", intentId)
    .maybeSingle();
  if (error || !data) return;
  const row = data as DeliveryRow;
  if (row.payment_status !== "paid") return;

  await settleEmail(row).catch(() => undefined);
}

async function settleEmail(row: DeliveryRow) {
  const columns = EMAIL;
  const requested = row.confirm_by_email === true;
  const providerConfigured = isContactEmailConfigured();
  const status = row.email_delivery_status ?? "not_requested";
  const attemptId = row.email_attempt_id;
  const attemptedAt = row.email_attempted_at;
  const dispatchStartedAt = row.email_dispatch_started_at;
  const acceptedAt = row.email_accepted_at;
  const nowMs = Date.now();
  const action = nextDeliveryAction({
    paymentVerifiedPaid: true,
    requested,
    providerConfigured,
    status,
    attemptedAt,
    dispatchStartedAt,
    acceptedAt,
    nowMs,
  });

  if (action === "skip" || action === "wait") return;
  if (action === "finish_sent") {
    await finishSent(row.id, columns, acceptedAt);
    return;
  }
  if (action === "hold") {
    await holdUnknown(row.id, columns, attemptedAt, nowMs);
    return;
  }

  const nextAttemptId = randomUUID();
  const at = new Date(nowMs).toISOString();
  const claimed =
    action === "reclaim"
      ? await reclaimAttempt(row.id, columns, attemptId, attemptedAt, nextAttemptId, at, nowMs)
      : await claimAttempt(row.id, columns, nextAttemptId, at);
  if (!claimed) return;

  const dispatched = await markDispatchStarted(row.id, columns, nextAttemptId, at);
  if (!dispatched) return;

  let accepted = false;
  try {
    const sent = await sendEmail(row);
    accepted = sent.ok;
  } catch {
    accepted = false;
  }

  if (accepted) {
    const recorded = await markProviderAccepted(row.id, columns, nextAttemptId, at);
    if (!recorded) return;
    await markProviderSent(row.id, columns, nextAttemptId, at);
    return;
  }
  await markProviderFailed(row.id, columns, nextAttemptId);
}

async function sendEmail(row: DeliveryRow) {
  return sendMembershipPaymentConfirmationEmail({
    fullName: row.full_name,
    email: row.email?.trim() ?? "",
    kind: row.kind,
    amountGbp: row.amount_gbp,
    donationAmountGbp: row.donation_amount_gbp,
    membershipYear: row.membership_year,
  });
}

function service() {
  return getSupabaseServiceRole();
}

async function claimAttempt(id: string, columns: ChannelColumns, attemptId: string, at: string) {
  const sb = service();
  if (!sb) return false;
  const claimed = await sb
    .from(TABLE)
    .update({
      [columns.status]: "sending",
      [columns.attemptId]: attemptId,
      [columns.attemptedAt]: at,
      [columns.dispatchStartedAt]: null,
      [columns.acceptedAt]: null,
    })
    .eq("id", id)
    .in(columns.status, ["pending", "failed"])
    .is(columns.acceptedAt, null)
    .select("id");
  return !claimed.error && Boolean(claimed.data?.length);
}

async function reclaimAttempt(
  id: string,
  columns: ChannelColumns,
  observedAttemptId: string | null,
  observedAttemptedAt: string | null,
  attemptId: string,
  at: string,
  nowMs: number,
) {
  const sb = service();
  if (!sb) return false;
  const cutoff = new Date(nowMs - DELIVERY_CLAIM_LEASE_MS).toISOString();
  let query = sb
    .from(TABLE)
    .update({
      [columns.status]: "sending",
      [columns.attemptId]: attemptId,
      [columns.attemptedAt]: at,
      [columns.dispatchStartedAt]: null,
      [columns.acceptedAt]: null,
    })
    .eq("id", id)
    .eq(columns.status, "sending")
    .is(columns.dispatchStartedAt, null)
    .is(columns.acceptedAt, null);
  query = observedAttemptId
    ? query.eq(columns.attemptId, observedAttemptId)
    : query.is(columns.attemptId, null);
  query = observedAttemptedAt
    ? query.lte(columns.attemptedAt, cutoff)
    : query.is(columns.attemptedAt, null);
  const claimed = await query.select("id");
  return !claimed.error && Boolean(claimed.data?.length);
}

async function markDispatchStarted(id: string, columns: ChannelColumns, attemptId: string, at: string) {
  const sb = service();
  if (!sb) return false;
  const marked = await sb
    .from(TABLE)
    .update({ [columns.dispatchStartedAt]: at })
    .eq("id", id)
    .eq(columns.status, "sending")
    .eq(columns.attemptId, attemptId)
    .is(columns.acceptedAt, null)
    .select("id");
  return !marked.error && Boolean(marked.data?.length);
}

async function markProviderAccepted(id: string, columns: ChannelColumns, attemptId: string, at: string) {
  const sb = service();
  if (!sb) return false;
  const marked = await sb
    .from(TABLE)
    .update({ [columns.acceptedAt]: at })
    .eq("id", id)
    .eq(columns.status, "sending")
    .eq(columns.attemptId, attemptId)
    .not(columns.dispatchStartedAt, "is", null)
    .select("id");
  return !marked.error && Boolean(marked.data?.length);
}

async function markProviderSent(id: string, columns: ChannelColumns, attemptId: string, at: string) {
  const sb = service();
  if (!sb) return false;
  await sb
    .from(TABLE)
    .update({ [columns.status]: "sent", [columns.sentAt]: at })
    .eq("id", id)
    .eq(columns.attemptId, attemptId)
    .not(columns.acceptedAt, "is", null)
    .in(columns.status, ["sending", "uncertain"]);
}

async function markProviderFailed(id: string, columns: ChannelColumns, attemptId: string) {
  const sb = service();
  if (!sb) return;
  await sb
    .from(TABLE)
    .update({ [columns.status]: "failed" })
    .eq("id", id)
    .eq(columns.status, "sending")
    .eq(columns.attemptId, attemptId)
    .is(columns.acceptedAt, null);
}

async function finishSent(id: string, columns: ChannelColumns, acceptedAt: string | null) {
  const sb = service();
  if (!sb) return;
  await sb
    .from(TABLE)
    .update({
      [columns.status]: "sent",
      [columns.sentAt]: acceptedAt ?? new Date().toISOString(),
    })
    .eq("id", id)
    .neq(columns.status, "sent")
    .not(columns.acceptedAt, "is", null);
}

async function holdUnknown(
  id: string,
  columns: ChannelColumns,
  attemptedAt: string | null,
  nowMs: number,
) {
  const sb = service();
  if (!sb) return;
  const cutoff = new Date(nowMs - DELIVERY_CLAIM_LEASE_MS).toISOString();
  let query = sb
    .from(TABLE)
    .update({ [columns.status]: "uncertain" })
    .eq("id", id)
    .eq(columns.status, "sending")
    .not(columns.dispatchStartedAt, "is", null)
    .is(columns.acceptedAt, null);
  query = attemptedAt ? query.lte(columns.attemptedAt, cutoff) : query.is(columns.attemptedAt, null);
  await query;
}
