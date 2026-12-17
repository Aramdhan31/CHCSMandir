import { NextResponse } from "next/server";
import { confirmMembershipPayment } from "@/lib/memberships/confirmPaidIntent";

/**
 * SumUp checkout webhook: POST { event_type, id }.
 * The published docs do not include a signature. The checkout is read back from SumUp
 * before any payment is marked paid. A temporary failure returns 503 so SumUp retries.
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

  if (!checkoutId || (eventType && eventType !== "CHECKOUT_STATUS_CHANGED")) {
    return new NextResponse(null, { status: 204 });
  }

  try {
    const result = await confirmMembershipPayment({ checkoutId });
    if (result.retry) return new NextResponse(null, { status: 503 });
  } catch {
    return new NextResponse(null, { status: 503 });
  }

  return new NextResponse(null, { status: 204 });
}
