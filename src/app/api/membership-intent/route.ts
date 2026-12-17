import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { getSupabaseServiceRole } from "@/lib/supabase/service";
import { londonCalendarYear, londonDateKey } from "@/lib/londonCalendar";
import {
  buildSumupDescription,
  computePaymentAmounts,
  hostedPaymentLinkCanBeReused,
  initialDeliveryStatus,
  type PaymentKind,
} from "@/lib/memberships/sumupPayment";
import { createSumupHostedCheckout, isSumupCheckoutConfigured } from "@/lib/sumup/checkout";
import { readRecaptchaToken, recaptchaRemoteIp, verifyRecaptchaToken } from "@/lib/security/recaptcha";

const TABLE = "membership_payment_intents";
const CHECKOUT_ERROR =
  "We could not open the secure payment page. Your details have been kept, so you can try again without entering them twice.";

function clean(s: unknown, max = 300) {
  const v = typeof s === "string" ? s.trim() : "";
  if (!v) return "";
  return v.length > max ? v.slice(0, max) : v;
}

function parseAmount(raw: unknown) {
  const t = clean(raw, 32);
  if (!t) return null;
  const n = Number(t.replace(/,/g, ""));
  if (!Number.isFinite(n) || n <= 0 || n > 100000) return null;
  return Math.round(n * 100) / 100;
}

function isValidEmail(raw: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw);
}

function newReceiptToken() {
  return randomBytes(32).toString("base64url");
}

function safeLog(error: unknown) {
  const msg = error instanceof Error ? error.message : "SumUp checkout failed.";
  console.error("[membership-intent]", msg.replace(/sup_sk_\S+/g, "[redacted]"));
}

type SavedIntent = {
  id: string;
  receipt_token: string;
  sumup_checkout_id: string | null;
  sumup_url: string | null;
  payment_status: string;
};

type IntentDraft = {
  fullName: string;
  nickname: string | null;
  email: string | null;
  phone: string;
  kind: PaymentKind;
  message: string | null;
  confirmByEmail: boolean;
  membershipYear: number;
  membershipAmountGbp: number;
  donationAmountGbp: number;
  totalGbp: number;
  userAgent: string | null;
};

export async function POST(req: Request) {
  const sb = getSupabaseServiceRole();
  if (!sb) {
    return NextResponse.json(
      { ok: false, error: "Payments are not available just now. Please try again later." },
      { status: 501 },
    );
  }
  if (!isSumupCheckoutConfigured()) {
    return NextResponse.json(
      { ok: false, error: "Payments are not available just now. Please try again later." },
      { status: 501 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON." }, { status: 400 });
  }

  const obj = (body ?? {}) as Record<string, unknown>;
  const fullName = clean(obj.fullName, 120);
  const nickname = clean(obj.nickname, 80) || null;
  const email = clean(obj.email, 200);
  const phone = clean(obj.phone, 60);
  const kindRaw = clean(obj.kind, 32);
  const kind: PaymentKind =
    kindRaw === "donation"
      ? "donation"
      : kindRaw === "membership_donation"
        ? "membership_donation"
        : "membership";
  const confirmByEmail = obj.confirmByEmail === true;
  const message = clean(obj.message, 600) || null;
  const retryId = clean(obj.intentId, 80);
  const retryToken = clean(obj.receiptToken, 120);

  if (!fullName || !phone) {
    return NextResponse.json({ ok: false, error: "Please enter your name and phone." }, { status: 400 });
  }
  if (confirmByEmail && !isValidEmail(email)) {
    return NextResponse.json(
      { ok: false, error: "Enter the email address that should receive the payment confirmation." },
      { status: 400 },
    );
  }
  if (email && !isValidEmail(email)) {
    return NextResponse.json(
      { ok: false, error: "Please enter a valid email address, or leave it blank." },
      { status: 400 },
    );
  }
  const amounts = computePaymentAmounts({
    kind,
    londonYmd: londonDateKey(),
    donationGbp: kind === "donation" ? parseAmount(obj.amountGbp) : parseAmount(obj.donationAmountGbp),
  });
  if (kind !== "membership" && amounts.donationAmountGbp <= 0) {
    return NextResponse.json(
      { ok: false, error: "Enter an amount greater than £0." },
      { status: 400 },
    );
  }

  const captcha = await verifyRecaptchaToken(readRecaptchaToken(body), "membership", recaptchaRemoteIp(req));
  if (!captcha.ok) {
    return NextResponse.json({ ok: false, error: captcha.message, recaptcha: "retry" }, { status: 400 });
  }

  const draft: IntentDraft = {
    fullName,
    nickname,
    email: email || null,
    phone,
    kind,
    message,
    confirmByEmail,
    membershipYear: londonCalendarYear(),
    membershipAmountGbp: amounts.membershipAmountGbp,
    donationAmountGbp: amounts.donationAmountGbp,
    totalGbp: amounts.totalGbp,
    userAgent: clean(req.headers.get("user-agent") ?? "", 240) || null,
  };

  const existing = await reusePendingIntent(sb, retryId, retryToken);
  if (retryId && !existing) {
    return NextResponse.json(
      { ok: false, error: "This payment could not be resumed. Please submit the form again." },
      { status: 409 },
    );
  }
  if (existing && !hostedPaymentLinkCanBeReused(existing.payment_status)) {
    return NextResponse.json(
      {
        ok: false,
        error: "This payment link has already been used. Please fill in the form again.",
      },
      { status: 409 },
    );
  }
  if (existing?.sumup_checkout_id) {
    if (!existing.sumup_url) {
      return NextResponse.json({ ok: false, error: CHECKOUT_ERROR, retryable: true, intentId: existing.id, receiptToken: existing.receipt_token }, { status: 502 });
    }
    return NextResponse.json({ ok: true, paymentUrl: existing.sumup_url });
  }

  let created: SavedIntent | null = null;
  try {
    created = existing ?? (await insertIntent(sb, draft));
  } catch (error) {
    if (error instanceof Error && error.message === "MIGRATION_REQUIRED") {
      return NextResponse.json(
        { ok: false, error: "Payments cannot be taken until the approved database update is applied." },
        { status: 501 },
      );
    }
    throw error;
  }
  if (!created) {
    return NextResponse.json({ ok: false, error: CHECKOUT_ERROR }, { status: 500 });
  }
  const intentId = created.id;
  const receiptToken = created.receipt_token;
  if (existing) {
    const { error } = await sb
      .from(TABLE)
      .update(intentUpdate(draft))
      .eq("id", intentId)
      .is("sumup_checkout_id", null);
    if (error) {
      return NextResponse.json(
        { ok: false, error: CHECKOUT_ERROR, retryable: true, intentId, receiptToken },
        { status: 500 },
      );
    }
  }

  try {
    const checkout = await createSumupHostedCheckout({
      checkoutReference: intentId,
      amountGbp: draft.totalGbp,
      description: buildSumupDescription({
        fullName: draft.fullName,
        kind: draft.kind,
        reference: intentId,
        year: draft.membershipYear,
      }),
      receiptToken,
    });
    const saved = await sb
      .from(TABLE)
      .update({
        sumup_checkout_id: checkout.id,
        sumup_url: checkout.hostedCheckoutUrl,
        payment_status: "pending",
      })
      .eq("id", intentId)
      .is("sumup_checkout_id", null)
      .select("sumup_url");
    if (saved.error) throw new Error(saved.error.message);
    const storedUrl =
      saved.data && saved.data[0] ? (saved.data[0] as { sumup_url: string | null }).sumup_url : null;
    if (storedUrl) return NextResponse.json({ ok: true, paymentUrl: storedUrl });
    const current = await sb.from(TABLE).select("sumup_url").eq("id", intentId).maybeSingle();
    const existingUrl = (current.data as { sumup_url?: string | null } | null)?.sumup_url;
    if (existingUrl) return NextResponse.json({ ok: true, paymentUrl: existingUrl });
    return NextResponse.json(
      { ok: false, error: CHECKOUT_ERROR, retryable: true, intentId, receiptToken },
      { status: 502 },
    );
  } catch (error) {
    safeLog(error);
    return NextResponse.json(
      { ok: false, error: CHECKOUT_ERROR, retryable: true, intentId, receiptToken },
      { status: 502 },
    );
  }
}

function intentUpdate(draft: IntentDraft) {
  return {
    full_name: draft.fullName,
    nickname: draft.nickname,
    email: draft.email,
    phone: draft.phone,
    kind: draft.kind,
    amount_gbp: draft.totalGbp,
    donation_amount_gbp: draft.kind === "membership" ? null : draft.donationAmountGbp,
    membership_year: draft.membershipYear,
    message: draft.message,
    user_agent: draft.userAgent,
    confirm_by_email: draft.confirmByEmail,
    email_delivery_status: initialDeliveryStatus(draft.confirmByEmail),
    payment_status: "pending",
  };
}

async function insertIntent(
  sb: NonNullable<ReturnType<typeof getSupabaseServiceRole>>,
  draft: IntentDraft,
) {
  const receiptToken = newReceiptToken();
  const { data, error } = await sb
    .from(TABLE)
    .insert({ ...intentUpdate(draft), receipt_token: receiptToken })
    .select("id,receipt_token")
    .single();
  if (error && /column|schema cache/i.test(error.message)) {
    throw new Error("MIGRATION_REQUIRED");
  }
  if (error || !data) return null;
  const row = data as { id: string; receipt_token: string };
  if (!row.id || !row.receipt_token) return null;
  const saved: SavedIntent = {
    id: row.id,
    receipt_token: row.receipt_token,
    sumup_checkout_id: null,
    sumup_url: null,
    payment_status: "pending",
  };
  return saved;
}

async function reusePendingIntent(
  sb: NonNullable<ReturnType<typeof getSupabaseServiceRole>>,
  intentId: string,
  receiptToken: string,
) {
  if (!intentId || !receiptToken) return null;
  const { data, error } = await sb
    .from(TABLE)
    .select("id,receipt_token,sumup_checkout_id,sumup_url,payment_status")
    .eq("id", intentId)
    .eq("receipt_token", receiptToken)
    .maybeSingle();
  if (error || !data) return null;
  const row = data as SavedIntent;
  if (row.payment_status === "paid") return row;
  return row;
}
