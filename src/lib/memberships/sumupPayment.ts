/**
 * Pure payment rules for SumUp Hosted Checkout.
 * Amounts are decided here so the browser cannot choose the membership fee.
 * SumUp's published checkout schema calls `description` a short string and does not
 * give a numeric maximum. This stays within 128 characters, which the current
 * integration already sends.
 */

export const MEMBERSHIP_FEE_UNTIL_2027_GBP = 15;
export const MEMBERSHIP_FEE_FROM_2027_GBP = 20;
/** London calendar day the membership fee becomes £20. */
export const MEMBERSHIP_FEE_SWITCH_LONDON_YMD = 20270101;
export const SUMUP_DESCRIPTION_MAX = 128;

export type PaymentKind = "membership" | "membership_donation" | "donation";
export type DeliveryStatus =
  | "not_requested"
  | "pending"
  | "sending"
  | "sent"
  | "failed"
  | "uncertain";
export type ConfirmationChannel = "email";
export type VerifiedPaymentState = "paid" | "pending" | "failed" | "expired" | "review";

export type SumupTransactionSnapshot = {
  id?: string;
  transaction_code?: string;
  amount?: number;
  currency?: string;
  timestamp?: string;
  status?: string;
};

/** Fields the site reads back from GET /v0.1/checkouts/{id}. */
export type SumupCheckoutSnapshot = {
  id?: string;
  status?: string;
  checkout_reference?: string;
  amount?: number;
  currency?: string;
  merchant_code?: string;
  transaction_code?: string;
  transaction_id?: string;
  transactions?: SumupTransactionSnapshot[];
};

export type StoredPaymentIntent = {
  id: string;
  amountGbp: number;
  currency?: "GBP";
  merchantCode?: string;
};

export function gbpToPence(amount: number): number {
  return Math.round(amount * 100);
}

export function membershipFeeGbpForLondonKey(londonYmd: number): number {
  return londonYmd >= MEMBERSHIP_FEE_SWITCH_LONDON_YMD
    ? MEMBERSHIP_FEE_FROM_2027_GBP
    : MEMBERSHIP_FEE_UNTIL_2027_GBP;
}

export function computePaymentAmounts(input: {
  kind: PaymentKind;
  londonYmd: number;
  donationGbp?: number | null;
}): { membershipAmountGbp: number; donationAmountGbp: number; totalGbp: number } {
  if (input.kind === "donation") {
    const donation = roundGbp(input.donationGbp ?? 0);
    return { membershipAmountGbp: 0, donationAmountGbp: donation, totalGbp: donation };
  }
  const membership = membershipFeeGbpForLondonKey(input.londonYmd);
  if (input.kind === "membership") {
    return { membershipAmountGbp: membership, donationAmountGbp: 0, totalGbp: membership };
  }
  const donation = roundGbp(input.donationGbp ?? 0);
  return {
    membershipAmountGbp: membership,
    donationAmountGbp: donation,
    totalGbp: roundGbp(membership + donation),
  };
}

function roundGbp(n: number): number {
  return Math.round(n * 100) / 100;
}

export function paymentKindLabel(kind: PaymentKind): string {
  if (kind === "donation") return "Donation";
  if (kind === "membership_donation") return "Membership + donation";
  return "Membership";
}

/** Name, payment type, and reference only. Email addresses and phone numbers are removed. */
export function buildSumupDescription(input: {
  fullName: string;
  kind: PaymentKind;
  reference: string;
  year: number;
}): string {
  const kind = paymentKindLabel(input.kind);
  const year = Number.isFinite(input.year) ? String(input.year) : "";
  const reference = input.reference.trim();
  const head = `CHCS ${kind} ${year}`.trim();
  const suffix = ` | ${reference}`;
  const roomForName = SUMUP_DESCRIPTION_MAX - head.length - suffix.length - 3;
  const name = roomForName > 0 ? sanitiseDescriptionName(input.fullName).slice(0, roomForName) : "";
  const description = name ? `${head} | ${name}${suffix}` : `${head}${suffix}`;
  return description.slice(0, SUMUP_DESCRIPTION_MAX);
}

function sanitiseDescriptionName(name: string): string {
  return name
    .replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g, "")
    .replace(/\+?\d[\d\s()-]{7,}\d/g, "")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** The SumUp page created for one form submission cannot take another payment after it is paid. */
export function hostedPaymentLinkCanBeReused(paymentStatus: string): boolean {
  return paymentStatus !== "paid";
}

export function initialDeliveryStatus(requested: boolean): DeliveryStatus {
  return requested ? "pending" : "not_requested";
}

/**
 * How long a `sending` claim is left alone. A second SumUp notification or a
 * page refresh during this window must not start another send.
 */
export const DELIVERY_CLAIM_LEASE_MS = 3 * 60 * 1000;

export type DeliveryAction = "skip" | "wait" | "send" | "reclaim" | "finish_sent" | "hold";

export type DeliveryAttempt = {
  status: DeliveryStatus;
  attemptId: string | null;
  attemptedAt: string | null;
  dispatchStartedAt: string | null;
  acceptedAt: string | null;
};

/**
 * Decide what to do with one confirmation method.
 * `send` and `reclaim` are the only actions that may contact the provider.
 * `finish_sent` records a provider acceptance that was not written through to `sent`.
 * `hold` closes an attempt whose provider result is unknown, without sending again.
 * Nothing here changes the payment status.
 */
export function nextDeliveryAction(input: {
  paymentVerifiedPaid: boolean;
  requested: boolean;
  providerConfigured: boolean;
  status: DeliveryStatus;
  attemptedAt: string | null;
  dispatchStartedAt: string | null;
  acceptedAt: string | null;
  nowMs: number;
  leaseMs?: number;
}): DeliveryAction {
  if (!input.paymentVerifiedPaid) return "skip";
  if (input.acceptedAt) return input.status === "sent" ? "skip" : "finish_sent";
  if (!input.requested) return "skip";
  if (input.status === "sent" || input.status === "not_requested" || input.status === "uncertain") {
    return "skip";
  }
  if (!input.providerConfigured) return "skip";
  if (input.status === "pending" || input.status === "failed") return "send";
  if (input.status !== "sending") return "skip";

  const leaseMs = input.leaseMs ?? DELIVERY_CLAIM_LEASE_MS;
  const attemptedMs = Date.parse(input.attemptedAt ?? "");
  const age = Number.isFinite(attemptedMs) ? input.nowMs - attemptedMs : leaseMs;
  if (age < leaseMs) return "wait";
  if (!input.dispatchStartedAt) return "reclaim";
  return "hold";
}

/** Claim a fresh or definitely failed attempt. A second caller loses. */
export function claimDelivery(
  record: DeliveryAttempt,
  attemptId: string,
  at: string,
): DeliveryAttempt | null {
  if (record.acceptedAt) return null;
  if (record.status !== "pending" && record.status !== "failed") return null;
  return {
    status: "sending",
    attemptId,
    attemptedAt: at,
    dispatchStartedAt: null,
    acceptedAt: null,
  };
}

/**
 * Take over a claim that died before the provider was contacted.
 * The observed attempt id must still be the one stored, so only one recovery wins.
 */
export function reclaimDelivery(
  record: DeliveryAttempt,
  observedAttemptId: string | null,
  attemptId: string,
  at: string,
  nowMs: number,
  leaseMs = DELIVERY_CLAIM_LEASE_MS,
): DeliveryAttempt | null {
  if (record.status !== "sending" || record.dispatchStartedAt || record.acceptedAt) return null;
  if (record.attemptId !== observedAttemptId) return null;
  const attemptedMs = Date.parse(record.attemptedAt ?? "");
  const age = Number.isFinite(attemptedMs) ? nowMs - attemptedMs : leaseMs;
  if (age < leaseMs) return null;
  return {
    status: "sending",
    attemptId,
    attemptedAt: at,
    dispatchStartedAt: null,
    acceptedAt: null,
  };
}

export function markDispatch(
  record: DeliveryAttempt,
  attemptId: string,
  at: string,
): DeliveryAttempt | null {
  if (record.status !== "sending" || record.attemptId !== attemptId || record.acceptedAt) return null;
  return { ...record, dispatchStartedAt: at };
}

export function markAccepted(
  record: DeliveryAttempt,
  attemptId: string,
  at: string,
): DeliveryAttempt | null {
  if (record.status !== "sending" || record.attemptId !== attemptId || !record.dispatchStartedAt) {
    return null;
  }
  return { ...record, acceptedAt: at };
}

export function markSent(record: DeliveryAttempt, attemptId: string): DeliveryAttempt | null {
  if (record.attemptId !== attemptId || !record.acceptedAt) return null;
  if (record.status === "sent") return record;
  if (record.status !== "sending" && record.status !== "uncertain") return null;
  return { ...record, status: "sent" };
}

export function markFailed(record: DeliveryAttempt, attemptId: string): DeliveryAttempt | null {
  if (record.status !== "sending" || record.attemptId !== attemptId || record.acceptedAt) return null;
  return { ...record, status: "failed" };
}

export function holdDelivery(record: DeliveryAttempt): DeliveryAttempt | null {
  if (record.status !== "sending" || !record.dispatchStartedAt || record.acceptedAt) return null;
  return { ...record, status: "uncertain" };
}

export function finishSentDelivery(record: DeliveryAttempt): DeliveryAttempt | null {
  if (!record.acceptedAt) return null;
  if (record.status === "sent") return record;
  return { ...record, status: "sent" };
}

/**
 * A confirmation may be attempted only after SumUp has verified the payment,
 * the customer asked for that method, and it has not already been sent.
 * A failed attempt can be retried. An in-flight or unknown attempt cannot.
 */
export function shouldAttemptDelivery(input: {
  paymentVerifiedPaid: boolean;
  requested: boolean;
  status: DeliveryStatus;
}): boolean {
  return (
    nextDeliveryAction({
      paymentVerifiedPaid: input.paymentVerifiedPaid,
      requested: input.requested,
      providerConfigured: true,
      status: input.status,
      attemptedAt: null,
      dispatchStartedAt: null,
      acceptedAt: null,
      nowMs: 0,
    }) === "send"
  );
}

export function confirmationChannels(input: { email: boolean }): ConfirmationChannel[] {
  return input.email ? ["email"] : [];
}

/** A message may be sent once, from pending, or again after a failed attempt. `sent` is closed. */
export function canSendDelivery(status: DeliveryStatus): boolean {
  return shouldAttemptDelivery({ paymentVerifiedPaid: true, requested: true, status });
}

export type CheckoutVerification = {
  state: VerifiedPaymentState;
  transactionCode: string | null;
  transactionId: string | null;
  paidAt: string | null;
  reason: string;
};

export function verifyCheckoutAgainstIntent(
  checkout: SumupCheckoutSnapshot,
  intent: StoredPaymentIntent,
): CheckoutVerification {
  const status = (checkout.status ?? "").toUpperCase();
  if (status === "FAILED") {
    return emptyVerification("failed", "SumUp reported the payment as failed.");
  }
  if (status === "EXPIRED") {
    return emptyVerification("expired", "The SumUp checkout expired before payment.");
  }
  if (status !== "PAID") {
    return emptyVerification("pending", "SumUp has not confirmed the payment yet.");
  }

  const reference = (checkout.checkout_reference ?? "").trim();
  if (!reference || reference !== intent.id) {
    return emptyVerification("review", "The SumUp reference does not match this form submission.");
  }
  if ((checkout.currency ?? "").toUpperCase() !== "GBP") {
    return emptyVerification("review", "The SumUp currency is not GBP.");
  }
  if (gbpToPence(checkout.amount ?? NaN) !== gbpToPence(intent.amountGbp)) {
    return emptyVerification("review", "The SumUp amount does not match the amount calculated on the website.");
  }
  if (
    intent.merchantCode &&
    checkout.merchant_code &&
    checkout.merchant_code !== intent.merchantCode
  ) {
    return emptyVerification("review", "The SumUp merchant does not match this website.");
  }

  const transactions = checkout.transactions ?? [];
  if (transactions.length > 0) {
    const successful = transactions.find(
      (tx) =>
        (tx.status ?? "").toUpperCase() === "SUCCESSFUL" &&
        (tx.currency ?? "").toUpperCase() === "GBP" &&
        gbpToPence(tx.amount ?? NaN) === gbpToPence(intent.amountGbp),
    );
    if (!successful) {
      return emptyVerification(
        "review",
        "SumUp marked the checkout paid, but no successful GBP transaction matches the amount.",
      );
    }
    return {
      state: "paid",
      transactionCode: successful.transaction_code?.trim() || checkout.transaction_code?.trim() || null,
      transactionId: successful.id?.trim() || checkout.transaction_id?.trim() || null,
      paidAt: successful.timestamp?.trim() || null,
      reason: "Payment verified with SumUp.",
    };
  }

  const code = checkout.transaction_code?.trim() || "";
  if (!code) {
    return emptyVerification(
      "review",
      "SumUp marked the checkout paid, but did not return a transaction code.",
    );
  }
  return {
    state: "paid",
    transactionCode: code,
    transactionId: checkout.transaction_id?.trim() || null,
    paidAt: null,
    reason: "Payment verified with SumUp.",
  };
}

function emptyVerification(state: VerifiedPaymentState, reason: string): CheckoutVerification {
  return { state, transactionCode: null, transactionId: null, paidAt: null, reason };
}

export function suggestMemberMatches(
  payerName: string,
  members: readonly { id: string; fullName: string }[],
): { id: string; fullName: string }[] {
  const wanted = normalName(payerName);
  if (!wanted) return [];
  return members
    .map((member) => ({ member, score: nameScore(wanted, normalName(member.fullName)) }))
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map((row) => row.member);
}

function normalName(name: string): string {
  return name.toLowerCase().replace(/[^a-z\s]/g, " ").replace(/\s+/g, " ").trim();
}

function nameScore(wanted: string, candidate: string): number {
  if (!candidate) return 0;
  if (wanted === candidate) return 3;
  if (candidate.includes(wanted) || wanted.includes(candidate)) return 2;
  const wantedParts = wanted.split(" ");
  const last = wantedParts[wantedParts.length - 1];
  if (last.length > 1 && candidate.split(" ").includes(last)) return 1;
  return 0;
}

export function membershipLinkDecision(input: {
  kind: PaymentKind;
  paymentStatus: string;
  manualReconciliation: string | null;
  alreadyPaidForYear: boolean;
}): { link: boolean; createPayment: boolean; reason: string } {
  if (input.kind === "donation") {
    return {
      link: false,
      createPayment: false,
      reason: "A donation-only payment is not a membership payment.",
    };
  }
  const verified =
    input.paymentStatus === "paid" || input.manualReconciliation === "paid_outside_checkout";
  if (!verified) {
    return {
      link: false,
      createPayment: false,
      reason: "Only a verified membership payment can be linked to a member.",
    };
  }
  if (input.alreadyPaidForYear) {
    return {
      link: true,
      createPayment: false,
      reason: "This member already has a payment for that year, so no second payment was added.",
    };
  }
  return {
    link: true,
    createPayment: true,
    reason: "Link the verified payment to the existing member.",
  };
}
