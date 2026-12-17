import { getSiteUrl } from "@/lib/siteUrl";
import type { SumupCheckoutSnapshot } from "@/lib/memberships/sumupPayment";

export type SumupCheckoutCreateInput = {
  /** Our membership_payment_intents.id. Sent to SumUp as checkout_reference. */
  checkoutReference: string;
  amountGbp: number;
  description: string;
  /** Unguessable token for the customer's confirmation page. Not the payment reference. */
  receiptToken: string;
};

export type SumupCheckoutCreated = {
  id: string;
  hostedCheckoutUrl: string;
};

type SumupCheckoutResource = SumupCheckoutSnapshot & {
  hosted_checkout_url?: string;
};

function sumupConfig() {
  const apiKey = process.env.SUMUP_API_KEY?.trim() || "";
  const merchantCode = process.env.SUMUP_MERCHANT_CODE?.trim() || "";
  return { apiKey, merchantCode };
}

export function isSumupCheckoutConfigured() {
  const { apiKey, merchantCode } = sumupConfig();
  return Boolean(apiKey && merchantCode);
}

export function getSumupMerchantCode() {
  return sumupConfig().merchantCode;
}

async function sumupFetch(path: string, init?: RequestInit) {
  const { apiKey } = sumupConfig();
  if (!apiKey) throw new Error("SUMUP_API_KEY is not configured.");
  const res = await fetch(`https://api.sumup.com${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const text = await res.text();
  let json: unknown = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { raw: text };
  }
  if (!res.ok) {
    const msg =
      json && typeof json === "object" && "message" in json && typeof (json as { message: unknown }).message === "string"
        ? (json as { message: string }).message
        : `SumUp request failed (${res.status}).`;
    throw new Error(msg);
  }
  return json;
}

/** Create a hosted SumUp checkout and return the payer URL. */
export async function createSumupHostedCheckout(
  input: SumupCheckoutCreateInput,
): Promise<SumupCheckoutCreated> {
  const { merchantCode } = sumupConfig();
  if (!isSumupCheckoutConfigured()) {
    throw new Error("SumUp checkout is not configured.");
  }

  const site = getSiteUrl().replace(/\/$/, "");
  const amount = Math.round(input.amountGbp * 100) / 100;

  const body = {
    checkout_reference: input.checkoutReference.slice(0, 64),
    amount,
    currency: "GBP",
    merchant_code: merchantCode,
    description: input.description.slice(0, 128),
    return_url: `${site}/api/sumup/webhook`,
    redirect_url: `${site}/membership/paid?token=${encodeURIComponent(input.receiptToken)}`,
    hosted_checkout: { enabled: true },
  };

  const json = (await sumupFetch("/v0.1/checkouts", {
    method: "POST",
    body: JSON.stringify(body),
  })) as SumupCheckoutResource;

  const id = typeof json.id === "string" ? json.id : "";
  const hostedCheckoutUrl =
    typeof json.hosted_checkout_url === "string" ? json.hosted_checkout_url : "";
  if (!id || !hostedCheckoutUrl) {
    throw new Error("SumUp did not return a hosted checkout URL.");
  }
  return { id, hostedCheckoutUrl };
}

export async function retrieveSumupCheckout(checkoutId: string): Promise<SumupCheckoutResource> {
  const json = (await sumupFetch(`/v0.1/checkouts/${encodeURIComponent(checkoutId)}`, {
    method: "GET",
  })) as SumupCheckoutResource;
  return json;
}
