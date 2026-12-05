import { NextResponse } from "next/server";
import { getSupabaseServiceRole } from "@/lib/supabase/service";
import { londonCalendarYear } from "@/lib/londonCalendar";
import {
  getDonationPaymentUrl,
  getMembershipFeeGbp,
  getMembershipPaymentUrl,
} from "@/content/site";
import {
  createSumupHostedCheckout,
  isSumupCheckoutConfigured,
} from "@/lib/sumup/checkout";

const TABLE = "membership_payment_intents";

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
  if (!raw) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw);
}

function paymentDescription(kind: string, year: number) {
  if (kind === "donation") return `CHCS Temple donation (${year})`;
  if (kind === "membership_donation") return `CHCS membership + donation ${year}`;
  return `CHCS yearly membership ${year}`;
}

export async function POST(req: Request) {
  const sb = getSupabaseServiceRole();
  if (!sb) {
    return NextResponse.json(
      { ok: false, error: "Supabase service role is not configured on the server." },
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
  const phone = clean(obj.phone, 60) || null;
  const kindRaw = clean(obj.kind, 32);
  const kind =
    kindRaw === "donation"
      ? "donation"
      : kindRaw === "membership_donation"
        ? "membership_donation"
        : "membership";
  const message = clean(obj.message, 600) || null;
  const membershipYear = londonCalendarYear();
  const userAgent = clean(req.headers.get("user-agent") ?? "", 240) || null;
  const membershipFee = getMembershipFeeGbp();
  const membershipLink = clean(getMembershipPaymentUrl(), 500);
  const donationLink = clean(getDonationPaymentUrl(), 500) || membershipLink;
  const fallbackSumupUrl =
    (kind === "donation" ? donationLink : membershipLink) || null;

  if (!fullName || !phone) {
    return NextResponse.json(
      { ok: false, error: "Missing fullName or phone." },
      { status: 400 },
    );
  }
  if (!isValidEmail(email)) {
    return NextResponse.json(
      { ok: false, error: "Please enter a valid email address, or leave it blank." },
      { status: 400 },
    );
  }

  let amountGbp: number | null = null;
  let donationAmountGbp: number | null = null;

  if (kind === "membership") {
    amountGbp = membershipFee;
    donationAmountGbp = null;
  } else if (kind === "donation") {
    amountGbp = parseAmount(obj.amountGbp);
    donationAmountGbp = null;
  } else {
    const extra = parseAmount(obj.donationAmountGbp);
    if (extra === null) {
      return NextResponse.json(
        { ok: false, error: "Enter your extra donation amount (more than £0)." },
        { status: 400 },
      );
    }
    donationAmountGbp = extra;
    amountGbp = Math.round((membershipFee + extra) * 100) / 100;
  }

  if (amountGbp === null) {
    return NextResponse.json({ ok: false, error: "Missing or invalid amount." }, { status: 400 });
  }

  const useSumupApi = isSumupCheckoutConfigured();
  const row = {
    full_name: fullName,
    nickname,
    email: email || null,
    phone,
    kind,
    amount_gbp: amountGbp,
    donation_amount_gbp: donationAmountGbp,
    membership_year: membershipYear,
    message,
    user_agent: userAgent,
    sumup_url: fallbackSumupUrl,
    payment_status: useSumupApi ? "pending" : "link_only",
  };

  const { data, error } = await sb
    .from(TABLE)
    .insert(row)
    .select("id")
    .single();

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  const intentId = (data as { id: string } | null)?.id ?? null;
  if (!intentId) {
    return NextResponse.json({ ok: false, error: "Could not create payment record." }, { status: 500 });
  }

  let paymentUrl = fallbackSumupUrl;

  if (useSumupApi) {
    try {
      const checkout = await createSumupHostedCheckout({
        checkoutReference: intentId,
        amountGbp,
        description: paymentDescription(kind, membershipYear),
      });
      paymentUrl = checkout.hostedCheckoutUrl;
      await sb
        .from(TABLE)
        .update({
          sumup_checkout_id: checkout.id,
          sumup_url: checkout.hostedCheckoutUrl,
        })
        .eq("id", intentId);
    } catch (e) {
      // Fall back to static payment link so the member can still pay.
      const msg = e instanceof Error ? e.message : "SumUp checkout failed.";
      console.error("[membership-intent] SumUp checkout error:", msg);
      await sb.from(TABLE).update({ payment_status: "link_only" }).eq("id", intentId);
    }
  }

  if (!paymentUrl) {
    return NextResponse.json({ ok: false, error: "Payment link is missing." }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    id: intentId,
    paymentUrl,
    emailOptionalNote: Boolean(email),
  });
}
