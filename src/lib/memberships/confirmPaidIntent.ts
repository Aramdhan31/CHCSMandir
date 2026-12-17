import { deliverPaymentConfirmations } from "@/lib/memberships/deliverPaymentConfirmations";
import { getSupabaseServiceRole } from "@/lib/supabase/service";
import { getSumupMerchantCode, retrieveSumupCheckout } from "@/lib/sumup/checkout";
import {
  verifyCheckoutAgainstIntent,
  type PaymentKind,
  type VerifiedPaymentState,
} from "@/lib/memberships/sumupPayment";

const TABLE = "membership_payment_intents";
const AUDIT = "membership_payment_audit";

type IntentRow = {
  id: string;
  full_name: string;
  kind: string;
  amount_gbp: number | null;
  donation_amount_gbp: number | null;
  payment_status: string;
  sumup_checkout_id: string | null;
  sumup_url: string | null;
  sumup_transaction_code: string | null;
  paid_at: string | null;
};

export type PublicPaymentReceipt = {
  fullName: string;
  kind: PaymentKind;
  membershipAmountGbp: number;
  donationAmountGbp: number;
  totalGbp: number;
  reference: string;
  transactionCode: string | null;
  paidAt: string | null;
};

export type PaymentConfirmResult = {
  state: VerifiedPaymentState | "missing";
  retry: boolean;
  receipt: PublicPaymentReceipt | null;
};

const COLUMNS =
  "id,full_name,kind,amount_gbp,donation_amount_gbp,payment_status,sumup_checkout_id,sumup_url,sumup_transaction_code,paid_at";

function asKind(kind: string): PaymentKind {
  if (kind === "donation" || kind === "membership_donation") return kind;
  return "membership";
}

function receiptFor(row: IntentRow, transactionCode: string | null, paidAt: string | null): PublicPaymentReceipt {
  const total = Number(row.amount_gbp ?? 0);
  const donation =
    row.kind === "donation"
      ? total
      : row.kind === "membership_donation"
        ? Number(row.donation_amount_gbp ?? 0)
        : 0;
  const membership = row.kind === "donation" ? 0 : Math.round((total - donation) * 100) / 100;
  return {
    fullName: row.full_name,
    kind: asKind(row.kind),
    membershipAmountGbp: membership,
    donationAmountGbp: donation,
    totalGbp: total,
    reference: row.id,
    transactionCode,
    paidAt,
  };
}

async function loadIntent(args: {
  checkoutId?: string;
  intentId?: string;
  receiptToken?: string;
}): Promise<IntentRow | null> {
  const sb = getSupabaseServiceRole();
  if (!sb) return null;
  const filters: Array<[string, string]> = [];
  if (args.checkoutId) filters.push(["sumup_checkout_id", args.checkoutId]);
  if (args.receiptToken) filters.push(["receipt_token", args.receiptToken]);
  if (args.intentId) filters.push(["id", args.intentId]);
  for (const [column, value] of filters) {
    const result = await sb.from(TABLE).select(COLUMNS).eq(column, value).maybeSingle();
    if (result.error) throw new Error(result.error.message);
    if (result.data) return result.data as IntentRow;
  }
  return null;
}

async function writeAudit(intentId: string, action: string, detail: string) {
  const sb = getSupabaseServiceRole();
  if (!sb) return;
  const { error } = await sb.from(AUDIT).insert({
    intent_id: intentId,
    action,
    detail,
    actor: "system",
  });
  if (error && !/membership_payment_audit|schema cache/i.test(error.message)) {
    console.error("[membership-payment] audit:", error.message);
  }
}

/**
 * Confirm a checkout with SumUp. Safe to call more than once.
 * An email is attempted only after this verification says the payment is paid.
 * A missing or unpaid checkout never produces a paid receipt or a confirmation.
 */
export async function confirmMembershipPayment(args: {
  checkoutId?: string;
  intentId?: string;
  receiptToken?: string;
}): Promise<PaymentConfirmResult> {
  const sb = getSupabaseServiceRole();
  if (!sb) return { state: "missing", retry: true, receipt: null };

  let row = await loadIntent(args);
  if (!row && args.checkoutId) {
    const checkout = await retrieveSumupCheckout(args.checkoutId);
    const reference = checkout.checkout_reference?.trim() ?? "";
    if (reference) row = await loadIntent({ intentId: reference });
  }
  if (!row) return { state: "missing", retry: false, receipt: null };

  const checkoutId = args.checkoutId || row.sumup_checkout_id || "";
  if (!checkoutId) {
    return { state: row.payment_status === "paid" ? "paid" : "pending", retry: false, receipt: null };
  }

  const checkout = await retrieveSumupCheckout(checkoutId);
  const verified = verifyCheckoutAgainstIntent(checkout, {
    id: row.id,
    amountGbp: Number(row.amount_gbp ?? 0),
    merchantCode: getSumupMerchantCode() || undefined,
  });

  if (row.payment_status === "paid" && verified.state === "paid") {
    if (row.sumup_url) {
      await sb.from(TABLE).update({ sumup_url: null }).eq("id", row.id).eq("payment_status", "paid");
    }
    await deliverPaymentConfirmations(row.id);
    return {
      state: "paid",
      retry: false,
      receipt: receiptFor(row, row.sumup_transaction_code, row.paid_at),
    };
  }

  const patch: Record<string, string | null> = {
    payment_status: verified.state,
    sumup_checkout_id: checkoutId,
  };
  if (verified.state === "paid") {
    patch.sumup_transaction_code = verified.transactionCode;
    patch.sumup_transaction_id = verified.transactionId;
    patch.paid_at = verified.paidAt ?? new Date().toISOString();
    patch.sumup_url = null;
  }

  let update = sb.from(TABLE).update(patch).eq("id", row.id);
  if (verified.state === "paid") {
    update = update.neq("payment_status", "paid");
  } else {
    update = update.neq("payment_status", "paid");
  }
  const updated = await update.select("id");
  if (updated.error) throw new Error(updated.error.message);

  if (updated.data && updated.data.length > 0) {
    await writeAudit(row.id, `payment_${verified.state}`, verified.reason);
  }

  if (verified.state !== "paid") {
    return { state: verified.state, retry: false, receipt: null };
  }

  await deliverPaymentConfirmations(row.id);
  const fresh = await loadIntent({ intentId: row.id });
  return {
    state: "paid",
    retry: false,
    receipt: fresh
      ? receiptFor(fresh, fresh.sumup_transaction_code ?? verified.transactionCode, fresh.paid_at ?? patch.paid_at)
      : receiptFor(row, verified.transactionCode, patch.paid_at),
  };
}
