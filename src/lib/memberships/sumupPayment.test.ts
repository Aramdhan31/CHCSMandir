import assert from "node:assert/strict";
import test from "node:test";
import {
  buildSumupDescription,
  canSendDelivery,
  confirmationChannels,
  hostedPaymentLinkCanBeReused,
  computePaymentAmounts,
  membershipFeeGbpForLondonKey,
  membershipLinkDecision,
  shouldAttemptDelivery,
  suggestMemberMatches,
  verifyCheckoutAgainstIntent,
} from "./sumupPayment.ts";

const intent = {
  id: "11111111-1111-4111-8111-111111111111",
  amountGbp: 15,
  merchantCode: "MXTEST",
};

test("membership fee stays £15 through 31 December 2026 and becomes £20 on 1 January 2027", () => {
  assert.equal(membershipFeeGbpForLondonKey(20261231), 15);
  assert.equal(membershipFeeGbpForLondonKey(20270101), 20);
});

test("membership and membership-plus-donation use the London fee", () => {
  assert.deepEqual(
    computePaymentAmounts({ kind: "membership", londonYmd: 20261209 }),
    { membershipAmountGbp: 15, donationAmountGbp: 0, totalGbp: 15 },
  );
  assert.deepEqual(
    computePaymentAmounts({ kind: "membership_donation", londonYmd: 20270101, donationGbp: 5 }),
    { membershipAmountGbp: 20, donationAmountGbp: 5, totalGbp: 25 },
  );
  assert.deepEqual(
    computePaymentAmounts({ kind: "donation", londonYmd: 20270101, donationGbp: 8.5 }),
    { membershipAmountGbp: 0, donationAmountGbp: 8.5, totalGbp: 8.5 },
  );
});

test("SumUp description names the person, payment type, and reference, without contact details", () => {
  const description = buildSumupDescription({
    fullName: "Jane Smith jane@example.com 07700900123",
    kind: "membership",
    reference: intent.id,
    year: 2026,
  });
  assert.match(description, /Jane Smith/);
  assert.match(description, /Membership/);
  assert.match(description, /2026/);
  assert.match(description, new RegExp(intent.id));
  assert.doesNotMatch(description, /example\.com/);
  assert.doesNotMatch(description, /07700900123/);
  assert.ok(description.length <= 128);
});

test("a paid checkout is accepted only when amount, currency, and reference match", () => {
  const paid = verifyCheckoutAgainstIntent(
    {
      status: "PAID",
      checkout_reference: intent.id,
      amount: 15,
      currency: "GBP",
      merchant_code: "MXTEST",
      transactions: [
        {
          id: "tx-1",
          transaction_code: "TEENSK4W2K",
          amount: 15,
          currency: "GBP",
          status: "SUCCESSFUL",
          timestamp: "2026-12-17T12:00:00.000Z",
        },
      ],
    },
    intent,
  );
  assert.equal(paid.state, "paid");
  assert.equal(paid.transactionCode, "TEENSK4W2K");
  assert.equal(paid.paidAt, "2026-12-17T12:00:00.000Z");

  assert.equal(
    verifyCheckoutAgainstIntent(
      { status: "PAID", checkout_reference: intent.id, amount: 20, currency: "GBP", transactions: [] },
      intent,
    ).state,
    "review",
  );
  assert.equal(
    verifyCheckoutAgainstIntent(
      { status: "PAID", checkout_reference: intent.id, amount: 15, currency: "EUR" },
      intent,
    ).state,
    "review",
  );
  assert.equal(
    verifyCheckoutAgainstIntent(
      { status: "PAID", checkout_reference: "other", amount: 15, currency: "GBP" },
      intent,
    ).state,
    "review",
  );
  assert.equal(
    verifyCheckoutAgainstIntent({ status: "FAILED", checkout_reference: intent.id, amount: 15, currency: "GBP" }, intent)
      .state,
    "failed",
  );
  assert.equal(
    verifyCheckoutAgainstIntent({ status: "EXPIRED" }, intent).state,
    "expired",
  );
  assert.equal(
    verifyCheckoutAgainstIntent({ status: "PENDING", checkout_reference: intent.id, amount: 15, currency: "GBP" }, intent)
      .state,
    "pending",
  );
});

test("returning from SumUp without a paid checkout is not treated as success", () => {
  const result = verifyCheckoutAgainstIntent({ status: "PENDING" }, intent);
  assert.notEqual(result.state, "paid");
});

test("the payment link from the form cannot be used again after the payment", () => {
  assert.equal(hostedPaymentLinkCanBeReused("pending"), true);
  assert.equal(hostedPaymentLinkCanBeReused("failed"), true);
  assert.equal(hostedPaymentLinkCanBeReused("expired"), true);
  assert.equal(hostedPaymentLinkCanBeReused("paid"), false);
});

test("confirmations are sent only after a verified payment, and only once per chosen method", () => {
  assert.deepEqual(confirmationChannels({ email: false }), []);
  assert.deepEqual(confirmationChannels({ email: true }), ["email"]);

  assert.equal(
    shouldAttemptDelivery({ paymentVerifiedPaid: false, requested: true, status: "pending" }),
    false,
  );
  assert.equal(
    shouldAttemptDelivery({ paymentVerifiedPaid: true, requested: false, status: "pending" }),
    false,
  );
  assert.equal(
    shouldAttemptDelivery({ paymentVerifiedPaid: true, requested: true, status: "pending" }),
    true,
  );
  assert.equal(
    shouldAttemptDelivery({ paymentVerifiedPaid: true, requested: true, status: "failed" }),
    true,
  );
  assert.equal(
    shouldAttemptDelivery({ paymentVerifiedPaid: true, requested: true, status: "sent" }),
    false,
  );
  assert.equal(
    shouldAttemptDelivery({ paymentVerifiedPaid: true, requested: true, status: "sending" }),
    false,
  );
  assert.equal(canSendDelivery("sent"), false);
});

test("donation-only payments are not membership payments, and a year is not recorded twice", () => {
  assert.equal(
    membershipLinkDecision({
      kind: "donation",
      paymentStatus: "paid",
      manualReconciliation: null,
      alreadyPaidForYear: false,
    }).createPayment,
    false,
  );
  const existing = membershipLinkDecision({
    kind: "membership",
    paymentStatus: "paid",
    manualReconciliation: null,
    alreadyPaidForYear: true,
  });
  assert.equal(existing.link, true);
  assert.equal(existing.createPayment, false);
  assert.equal(
    membershipLinkDecision({
      kind: "membership",
      paymentStatus: "link_only",
      manualReconciliation: null,
      alreadyPaidForYear: false,
    }).link,
    false,
  );
});

test("member suggestions prefer the same name and do not invent a new member", () => {
  const matches = suggestMemberMatches("Jane Smith", [
    { id: "a", fullName: "Arjun Ramdhan" },
    { id: "b", fullName: "Jane Smith" },
  ]);
  assert.deepEqual(matches.map((m) => m.id), ["b"]);
});
