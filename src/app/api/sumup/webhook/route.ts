import { NextResponse } from "next/server";
import { getSupabaseServiceRole } from "@/lib/supabase/service";
import { retrieveSumupCheckout } from "@/lib/sumup/checkout";
import { sendMembershipPaymentConfirmationEmail } from "@/lib/memberships/paymentConfirmationEmail";

const TABLE = "membership_payment_intents";

type IntentRow = {
  id: string;
  full_name: string;
  email: string | null;
  kind: string;
  amount_gbp: number | null;
  donation_amount_gbp: number | null;
  membership_year: number | null;
  payment_status: string;
  confirmation_sent_at: string | null;
};

/**
 * SumUp checkout webhook: POST { event_type, id }.
 * Always verify by retrieving the checkout before treating payment as PAID.
 */
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return new NextResponse(null, { status: 400 });
  }

  const obj = (body ?? {}) as Record<string, unknown>;
  const eventType = typeof obj.event_type === "string" ? obj.event_type : "";
  const checkoutId = typeof obj.id === "string" ? obj.id.trim() : "";

  // Acknowledge unknown events quickly (SumUp may add types later).
  if (!checkoutId || (eventType && eventType !== "CHECKOUT_STATUS_CHANGED")) {
    return new NextResponse(null, { status: 204 });
  }

  const sb = getSupabaseServiceRole();
  if (!sb) return new NextResponse(null, { status: 204 });

  try {
    const checkout = await retrieveSumupCheckout(checkoutId);
    const status = (checkout.status ?? "").toUpperCase();
    const reference =
      typeof checkout.checkout_reference === "string"
        ? checkout.checkout_reference.trim()
        : "";

    const paymentStatus =
      status === "PAID"
        ? "paid"
        : status === "FAILED"
          ? "failed"
          : status === "EXPIRED"
            ? "expired"
            : "pending";

    // Prefer lookup by SumUp checkout id; fall back to our intent UUID reference.
    let row: IntentRow | null = null;
    {
      const byCheckout = await sb
        .from(TABLE)
        .select(
          "id,full_name,email,kind,amount_gbp,donation_amount_gbp,membership_year,payment_status,confirmation_sent_at",
        )
        .eq("sumup_checkout_id", checkoutId)
        .maybeSingle();
      if (!byCheckout.error && byCheckout.data) row = byCheckout.data as IntentRow;
    }
    if (!row && reference) {
      const byRef = await sb
        .from(TABLE)
        .select(
          "id,full_name,email,kind,amount_gbp,donation_amount_gbp,membership_year,payment_status,confirmation_sent_at",
        )
        .eq("id", reference)
        .maybeSingle();
      if (!byRef.error && byRef.data) row = byRef.data as IntentRow;
    }

    if (!row) return new NextResponse(null, { status: 204 });

    await sb
      .from(TABLE)
      .update({
        payment_status: paymentStatus,
        sumup_checkout_id: checkoutId,
      })
      .eq("id", row.id);

    if (paymentStatus === "paid" && !row.confirmation_sent_at && row.email?.trim()) {
      const sent = await sendMembershipPaymentConfirmationEmail({
        fullName: row.full_name,
        email: row.email,
        kind: row.kind,
        amountGbp: row.amount_gbp,
        donationAmountGbp: row.donation_amount_gbp,
        membershipYear: row.membership_year,
      });
      if (sent.ok) {
        await sb
          .from(TABLE)
          .update({ confirmation_sent_at: new Date().toISOString() })
          .eq("id", row.id);
      }
    }
  } catch {
    // Still 2xx so SumUp does not hammer retries for app bugs; checkout re-fetch can retry later.
    return new NextResponse(null, { status: 204 });
  }

  return new NextResponse(null, { status: 204 });
}
