import { NextResponse } from "next/server";
import { getSupabaseServiceRole } from "@/lib/supabase/service";
import { londonCalendarYear } from "@/lib/londonCalendar";
import {
  getDonationPaymentUrl,
  getMembershipFeeGbp,
  getMembershipPaymentUrl,
  visit,
} from "@/content/site";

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
  // Donation-only → open SumUp link; membership / membership+donation → fixed £15/£20 by year.
  const sumupUrl =
    (kind === "donation" ? donationLink : membershipLink) || null;

  if (!fullName || !phone) {
    return NextResponse.json(
      { ok: false, error: "Missing fullName or phone." },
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
    sumup_url: sumupUrl,
  };

  const { data, error } = await sb
    .from(TABLE)
    .insert(row)
    .select("id")
    .single();

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, id: (data as { id: string } | null)?.id ?? null });
}
