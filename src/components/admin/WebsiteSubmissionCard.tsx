"use client";

import { useMemo, useState } from "react";
import {
  linkWebsitePaymentToMemberAction,
  manuallyReconcileWebsitePaymentAction,
  recheckWebsitePaymentAction,
  type WebsiteMembershipSubmission,
} from "@/app/admin/membership/membershipDataActions";
import { suggestMemberMatches } from "@/lib/memberships/sumupPayment";
import type { MemberProfile } from "@/lib/memberships/types";

function money(amount: number | null) {
  if (amount == null) return "—";
  return `£${amount.toFixed(2)}`;
}

function kindLabel(kind: WebsiteMembershipSubmission["kind"]) {
  if (kind === "donation") return "Donation only";
  if (kind === "membership_donation") return "Membership + donation";
  return "Membership";
}

function statusLabel(status: string) {
  if (status === "paid") return "Paid";
  if (status === "link_only") return "Old payment link";
  if (status === "pending") return "Pending";
  if (status === "failed") return "Failed";
  if (status === "expired") return "Expired";
  if (status === "review") return "Needs a check";
  return status;
}

function deliveryLabel(status: string) {
  if (status === "pending") return "Waiting to send";
  if (status === "sending") return "Sending";
  if (status === "sent") return "Sent";
  if (status === "failed") return "Failed — will retry";
  if (status === "uncertain") return "Interrupted after contact — not sent again";
  return "Not requested";
}

export function WebsiteSubmissionCard({
  submission,
  members,
  canEdit,
  onChanged,
}: {
  submission: WebsiteMembershipSubmission;
  members: MemberProfile[];
  canEdit: boolean;
  onChanged: () => Promise<void>;
}) {
  const [note, setNote] = useState("");
  const [transactionCode, setTransactionCode] = useState("");
  const [memberId, setMemberId] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const s = submission;
  const matches = useMemo(
    () => suggestMemberMatches(s.fullName, members),
    [members, s.fullName],
  );
  const canLink =
    s.kind !== "donation" &&
    (s.paymentStatus === "paid" || s.manualReconciliation === "paid_outside_checkout") &&
    !s.linkedMemberId;

  async function run(task: () => Promise<{ ok: boolean; message?: string }>) {
    setBusy(true);
    setMessage(null);
    try {
      const result = await task();
      setMessage(result.message ?? (result.ok ? "Saved." : "Could not save."));
      if (result.ok) await onChanged();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="space-y-2 px-4 py-4">
      <p className="text-sm font-bold uppercase tracking-wide text-gold-dim">Website form</p>
      <p className="font-display text-xl font-semibold text-deep">{s.fullName}</p>
      {s.nickname ? <p className="text-base text-earth">Known as {s.nickname}</p> : null}
      <p className="break-words text-base text-earth">{[s.email, s.phone].filter(Boolean).join(" · ") || "No email or phone"}</p>
      <dl className="grid grid-cols-1 gap-1 text-sm text-earth sm:grid-cols-2">
        <div><dt className="font-semibold text-deep">Payment type</dt><dd>{kindLabel(s.kind)}</dd></div>
        <div><dt className="font-semibold text-deep">Membership year</dt><dd>{s.membershipYear ?? "—"}</dd></div>
        <div><dt className="font-semibold text-deep">Membership amount</dt><dd>{money(s.membershipAmountGbp)}</dd></div>
        <div><dt className="font-semibold text-deep">Donation amount</dt><dd>{money(s.donationAmountGbp)}</dd></div>
        <div><dt className="font-semibold text-deep">Total</dt><dd>{money(s.totalGbp)}</dd></div>
        <div><dt className="font-semibold text-deep">Status</dt><dd>{statusLabel(s.paymentStatus)}</dd></div>
        <div><dt className="font-semibold text-deep">Payment date</dt><dd>{s.paidAt ? s.paidAt.slice(0, 10) : "—"}</dd></div>
        <div><dt className="font-semibold text-deep">SumUp transaction</dt><dd>{s.transactionCode ?? "—"}</dd></div>
        <div className="sm:col-span-2"><dt className="font-semibold text-deep">Payment reference</dt><dd className="break-all">{s.id}</dd></div>
        <div><dt className="font-semibold text-deep">Email confirmation</dt><dd>{s.confirmByEmail ? "Requested" : "Not requested"} · {deliveryLabel(s.emailDeliveryStatus)}</dd></div>
      </dl>
      {s.message ? <p className="text-base text-deep"><span className="font-semibold">Note: </span>{s.message}</p> : null}
      {s.manualReconciliation ? (
        <p className="text-sm text-earth">
          Manual check: {s.manualReconciliation.replaceAll("_", " ")}
          {s.manualReconciliationNote ? ` — ${s.manualReconciliationNote}` : ""}
        </p>
      ) : null}
      {s.linkedMemberId ? <p className="text-sm text-earth">Linked to an existing member.</p> : null}
      {message ? <p className="text-sm font-semibold text-deep">{message}</p> : null}

      {canEdit && s.sumupCheckoutId && s.paymentStatus !== "paid" ? (
        <button
          type="button"
          disabled={busy}
          onClick={() => void run(async () => recheckWebsitePaymentAction(s.id))}
          className="rounded-full border border-earth/25 px-3 py-1.5 text-sm font-semibold text-deep disabled:opacity-50"
        >
          Check this payment with SumUp
        </button>
      ) : null}

      {canEdit && s.paymentStatus === "link_only" && !s.manualReconciliation ? (
        <form
          className="space-y-2 rounded-xl border border-earth/15 p-3"
          onSubmit={(ev) => {
            ev.preventDefault();
            const outcome = new FormData(ev.currentTarget).get("outcome");
            if (outcome !== "paid_outside_checkout" && outcome !== "not_paid" && outcome !== "duplicate") return;
            void run(() =>
              manuallyReconcileWebsitePaymentAction({
                intentId: s.id,
                outcome,
                note,
                transactionCode,
              }),
            );
          }}
        >
          <p className="text-sm font-semibold text-deep">Old payment link</p>
          <p className="text-sm text-earth">This submission stayed on the reusable SumUp link. Record what the committee found, without creating a new member.</p>
          <label className="block text-sm text-deep">
            What happened
            <select name="outcome" className="mt-1 w-full rounded-md border border-earth/20 bg-white px-2 py-1.5" defaultValue="paid_outside_checkout">
              <option value="paid_outside_checkout">Paid on the old SumUp link</option>
              <option value="not_paid">Not paid</option>
              <option value="duplicate">Duplicate</option>
            </select>
          </label>
          <label className="block text-sm text-deep">
            SumUp transaction code, if you have it
            <input value={transactionCode} onChange={(ev) => setTransactionCode(ev.target.value)} className="mt-1 w-full rounded-md border border-earth/20 px-2 py-1.5" />
          </label>
          <label className="block text-sm text-deep">
            Note for the audit trail
            <input required value={note} onChange={(ev) => setNote(ev.target.value)} className="mt-1 w-full rounded-md border border-earth/20 px-2 py-1.5" />
          </label>
          <button type="submit" disabled={busy} className="rounded-full bg-gold px-3 py-1.5 text-sm font-semibold text-deep disabled:opacity-50">
            Save reconciliation
          </button>
        </form>
      ) : null}

      {canEdit && canLink ? (
        <form
          className="space-y-2"
          onSubmit={(ev) => {
            ev.preventDefault();
            if (!memberId) return;
            void run(() => linkWebsitePaymentToMemberAction({ intentId: s.id, memberId }));
          }}
        >
          <label className="block text-sm text-deep">
            Link to an existing member
            <select value={memberId} onChange={(ev) => setMemberId(ev.target.value)} className="mt-1 w-full rounded-md border border-earth/20 bg-white px-2 py-1.5">
              <option value="">Choose a member</option>
              {matches.map((m) => (
                <option key={m.id} value={m.id}>{m.fullName} (name match)</option>
              ))}
              {members.filter((m) => !matches.some((match) => match.id === m.id)).map((m) => (
                <option key={m.id} value={m.id}>{m.fullName}</option>
              ))}
            </select>
          </label>
          <button type="submit" disabled={busy || !memberId} className="rounded-full border border-earth/25 px-3 py-1.5 text-sm font-semibold text-deep disabled:opacity-50">
            Link payment
          </button>
        </form>
      ) : null}
    </li>
  );
}
