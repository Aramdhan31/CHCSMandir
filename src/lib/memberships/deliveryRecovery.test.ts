import assert from "node:assert/strict";
import test from "node:test";
import {
  claimDelivery,
  DELIVERY_CLAIM_LEASE_MS,
  finishSentDelivery,
  holdDelivery,
  markAccepted,
  markDispatch,
  markFailed,
  markSent,
  nextDeliveryAction,
  reclaimDelivery,
  type DeliveryAttempt,
} from "./sumupPayment.ts";

const lease = DELIVERY_CLAIM_LEASE_MS;
const t0 = Date.parse("2026-12-17T12:00:00.000Z");

function pending(): DeliveryAttempt {
  return {
    status: "pending",
    attemptId: null,
    attemptedAt: null,
    dispatchStartedAt: null,
    acceptedAt: null,
  };
}

function actionFor(record: DeliveryAttempt, nowMs: number, requested = true, paid = true) {
  return nextDeliveryAction({
    paymentVerifiedPaid: paid,
    requested,
    providerConfigured: true,
    status: record.status,
    attemptedAt: record.attemptedAt,
    dispatchStartedAt: record.dispatchStartedAt,
    acceptedAt: record.acceptedAt,
    nowMs,
  });
}

type Mode = "accept" | "reject" | "crash-before-dispatch" | "crash-after-dispatch" | "crash-after-accept";

/** Applies one confirmation pass the same way the database claim does. */
function runPass(record: DeliveryAttempt, nowMs: number, mode: Mode, attemptId: string, requested = true, paid = true) {
  let providerCalls = 0;
  const action = actionFor(record, nowMs, requested, paid);
  if (action === "skip" || action === "wait") return { record, providerCalls };
  if (action === "finish_sent") return { record: finishSentDelivery(record) ?? record, providerCalls };
  if (action === "hold") return { record: holdDelivery(record) ?? record, providerCalls };

  const at = new Date(nowMs).toISOString();
  const claimed =
    action === "send"
      ? claimDelivery(record, attemptId, at)
      : reclaimDelivery(record, record.attemptId, attemptId, at, nowMs);
  if (!claimed) return { record, providerCalls };
  if (mode === "crash-before-dispatch") return { record: claimed, providerCalls };

  const dispatched = markDispatch(claimed, attemptId, at);
  if (!dispatched) return { record: claimed, providerCalls };
  if (mode === "crash-after-dispatch") return { record: dispatched, providerCalls };

  providerCalls += 1;
  if (mode === "reject") return { record: markFailed(dispatched, attemptId) ?? dispatched, providerCalls };

  const accepted = markAccepted(dispatched, attemptId, at);
  if (!accepted) return { record: dispatched, providerCalls };
  if (mode === "crash-after-accept") return { record: accepted, providerCalls };
  return { record: markSent(accepted, attemptId) ?? accepted, providerCalls };
}

test("a confirmation is not sent unless the payment is verified and that method was chosen", () => {
  const open = pending();
  assert.equal(actionFor(open, t0, true, false), "skip");
  assert.equal(actionFor({ ...open, status: "not_requested" }, t0, false, true), "skip");
  assert.equal(actionFor(open, t0, true, true), "send");
  assert.equal(
    nextDeliveryAction({
      paymentVerifiedPaid: true,
      requested: true,
      providerConfigured: false,
      status: "pending",
      attemptedAt: null,
      dispatchStartedAt: null,
      acceptedAt: null,
      nowMs: t0,
    }),
    "skip",
  );
});

test("an email confirmation is sent only when the customer asked for one", () => {
  const open = pending();
  assert.equal(actionFor(open, t0, true), "send");
  assert.equal(actionFor(open, t0, false), "skip");
  assert.equal(actionFor({ ...open, status: "not_requested" }, t0, false), "skip");
});

test("a successful confirmation is not sent again", () => {
  const first = runPass(pending(), t0, "accept", "attempt-1");
  assert.equal(first.providerCalls, 1);
  assert.equal(first.record.status, "sent");
  const refresh = runPass(first.record, t0 + 1_000, "accept", "attempt-2");
  const laterWebhook = runPass(first.record, t0 + lease + 1_000, "accept", "attempt-3");
  assert.equal(refresh.providerCalls, 0);
  assert.equal(laterWebhook.providerCalls, 0);
  assert.equal(refresh.record.status, "sent");
});

test("a rejected confirmation can be retried, and the successful retry is not repeated", () => {
  const failed = runPass(pending(), t0, "reject", "attempt-1");
  assert.equal(failed.providerCalls, 1);
  assert.equal(failed.record.status, "failed");
  assert.equal(failed.record.acceptedAt, null);

  const retried = runPass(failed.record, t0 + 1_000, "accept", "attempt-2");
  assert.equal(retried.providerCalls, 1);
  assert.equal(retried.record.status, "sent");

  const again = runPass(retried.record, t0 + 2_000, "accept", "attempt-3");
  assert.equal(again.providerCalls, 0);
});

test("an interruption before the provider is contacted is sent once after the lease", () => {
  const interrupted = runPass(pending(), t0, "crash-before-dispatch", "attempt-1");
  assert.equal(interrupted.providerCalls, 0);
  assert.equal(interrupted.record.status, "sending");
  assert.equal(interrupted.record.dispatchStartedAt, null);

  const duringLease = runPass(interrupted.record, t0 + lease - 1, "accept", "attempt-2");
  assert.equal(duringLease.providerCalls, 0);
  assert.equal(duringLease.record.attemptId, "attempt-1");

  const recovered = runPass(interrupted.record, t0 + lease, "accept", "attempt-2");
  assert.equal(recovered.providerCalls, 1);
  assert.equal(recovered.record.status, "sent");

  const refresh = runPass(recovered.record, t0 + lease + 5_000, "accept", "attempt-3");
  assert.equal(refresh.providerCalls, 0);
});

test("an interruption after the provider was contacted is not sent again", () => {
  const interrupted = runPass(pending(), t0, "crash-after-dispatch", "attempt-1");
  assert.equal(interrupted.providerCalls, 0);
  assert.ok(interrupted.record.dispatchStartedAt);
  assert.equal(interrupted.record.acceptedAt, null);

  const duringLease = runPass(interrupted.record, t0 + 1_000, "accept", "attempt-2");
  assert.equal(duringLease.providerCalls, 0);

  const recovered = runPass(interrupted.record, t0 + lease, "accept", "attempt-3");
  assert.equal(recovered.providerCalls, 0);
  assert.equal(recovered.record.status, "uncertain");

  const later = runPass(recovered.record, t0 + lease * 2, "accept", "attempt-4");
  assert.equal(later.providerCalls, 0);
  assert.equal(later.record.status, "uncertain");
});

test("an interruption after the provider accepted the message is completed without a second send", () => {
  const interrupted = runPass(pending(), t0, "crash-after-accept", "attempt-1");
  assert.equal(interrupted.providerCalls, 1);
  assert.ok(interrupted.record.acceptedAt);
  assert.equal(interrupted.record.status, "sending");

  const recovered = runPass(interrupted.record, t0 + lease, "accept", "attempt-2");
  assert.equal(recovered.providerCalls, 0);
  assert.equal(recovered.record.status, "sent");
  assert.equal(recovered.record.acceptedAt, interrupted.record.acceptedAt);
});

test("only one of two overlapping claims can contact the provider", () => {
  const at = new Date(t0).toISOString();
  const first = claimDelivery(pending(), "attempt-1", at);
  const secondOnOriginal = claimDelivery(pending(), "attempt-2", at);
  assert.ok(first);
  assert.ok(secondOnOriginal);
  assert.equal(claimDelivery(first, "attempt-2", at), null);
  assert.equal(markDispatch(first, "attempt-2", at), null);
  assert.ok(markDispatch(first, "attempt-1", at));

  const stale: DeliveryAttempt = {
    status: "sending",
    attemptId: "attempt-1",
    attemptedAt: at,
    dispatchStartedAt: null,
    acceptedAt: null,
  };
  const winner = reclaimDelivery(stale, "attempt-1", "attempt-2", new Date(t0 + lease).toISOString(), t0 + lease);
  const loser = winner
    ? reclaimDelivery(winner, "attempt-1", "attempt-3", new Date(t0 + lease).toISOString(), t0 + lease)
    : null;
  assert.ok(winner);
  assert.equal(loser, null);
  assert.equal(markDispatch(winner, "attempt-3", at), null);
});

test("a recorded acceptance cannot be turned back into a failed retry", () => {
  const at = new Date(t0).toISOString();
  const claimed = claimDelivery(pending(), "attempt-1", at);
  assert.ok(claimed);
  const dispatched = markDispatch(claimed, "attempt-1", at);
  assert.ok(dispatched);
  const accepted = markAccepted(dispatched, "attempt-1", at);
  assert.ok(accepted);
  assert.equal(markFailed(accepted, "attempt-1"), null);
  assert.equal(markSent(dispatched, "attempt-1"), null);
  assert.deepEqual(Object.keys(accepted).sort(), [
    "acceptedAt",
    "attemptId",
    "attemptedAt",
    "dispatchStartedAt",
    "status",
  ]);
});
