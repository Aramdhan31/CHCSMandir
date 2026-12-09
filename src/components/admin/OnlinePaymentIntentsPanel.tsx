"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  deleteOnlinePaymentIntentAction,
  listOnlinePaymentIntentsAction,
  type OnlinePaymentIntent,
} from "@/app/admin/membership/onlinePaymentIntentsActions";
import { formatAdminDateTimeParts } from "@/lib/admin/formatAdminDate";

function matchesQuery(row: OnlinePaymentIntent, qRaw: string): boolean {
  const q = qRaw.trim().toLowerCase();
  if (!q) return true;
  const hay = [
    row.fullName,
    row.nickname ?? "",
    row.email ?? "",
    row.phone ?? "",
    row.kind,
    row.amountGbp !== null ? String(row.amountGbp) : "",
    row.donationAmountGbp !== null ? String(row.donationAmountGbp) : "",
    row.membershipYear ? String(row.membershipYear) : "",
    row.message ?? "",
  ]
    .join(" ")
    .toLowerCase();
  if (hay.includes(q)) return true;
  const words = q.split(/\s+/).filter(Boolean);
  if (words.length > 1 && words.every((w) => hay.includes(w))) return true;
  const digits = q.replace(/\D/g, "");
  if (digits.length >= 3 && (row.phone ?? "").replace(/\D/g, "").includes(digits)) return true;
  return false;
}

function formatKindLabel(kind: OnlinePaymentIntent["kind"]) {
  if (kind === "donation") return "Donation";
  if (kind === "membership_donation") return "Membership + donation";
  return "Membership";
}

function formatAmountCell(r: OnlinePaymentIntent): string {
  if (r.amountGbp === null) return "—";
  if (
    r.kind === "membership_donation" &&
    r.donationAmountGbp !== null &&
    r.donationAmountGbp > 0
  ) {
    const membershipPart = Math.round((r.amountGbp - r.donationAmountGbp) * 100) / 100;
    return `£${membershipPart.toFixed(2)} + £${r.donationAmountGbp.toFixed(2)} = £${r.amountGbp.toFixed(2)}`;
  }
  return `£${r.amountGbp.toFixed(2)}`;
}

export function OnlinePaymentIntentsPanel({ canEdit }: { canEdit: boolean }) {
  const [rows, setRows] = useState<OnlinePaymentIntent[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const loaded = await listOnlinePaymentIntentsAction();
      if (!loaded.ok) {
        setError(loaded.message);
        return;
      }
      setRows(loaded.rows);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load online submissions.");
    } finally {
      setHydrated(true);
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const filtered = useMemo(() => rows.filter((r) => matchesQuery(r, search)), [rows, search]);

  const onDelete = useCallback(
    async (row: OnlinePaymentIntent) => {
      if (!canEdit || deletingId) return;
      const label = row.nickname ? `${row.fullName} (${row.nickname})` : row.fullName;
      if (!window.confirm(`Delete online submission for ${label}? This cannot be undone.`)) {
        return;
      }
      setDeletingId(row.id);
      setError(null);
      try {
        await deleteOnlinePaymentIntentAction(row.id);
        setRows((prev) => prev.filter((r) => r.id !== row.id));
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not delete submission.");
      } finally {
        setDeletingId(null);
      }
    },
    [canEdit, deletingId],
  );

  return (
    <div className="space-y-5 text-earth sm:space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h2 className="font-display text-2xl font-bold text-deep sm:text-3xl">Online memberships</h2>
          <p className="mt-1.5 text-base leading-relaxed text-earth">
            Details people enter <strong className="text-deep">before</strong> they pay on SumUp.
          </p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() => void refresh()}
          className="inline-flex min-h-12 w-full items-center justify-center rounded-xl border-2 border-earth/25 bg-white px-5 text-base font-semibold text-deep transition hover:border-gold disabled:opacity-50 sm:w-auto"
        >
          Refresh list
        </button>
      </div>

      <div role="search">
        <label className="mb-1.5 block text-base font-semibold text-deep" htmlFor="online-search">
          Search
        </label>
        <input
          id="online-search"
          type="search"
          value={search}
          onChange={(ev) => setSearch(ev.target.value)}
          placeholder="Name, phone, email…"
          className="block w-full min-h-14 rounded-xl border-2 border-earth/25 bg-white px-4 py-3 text-lg text-ink outline-none placeholder:text-earth/45 focus:border-gold focus:ring-2 focus:ring-gold/30"
        />
      </div>

      {error ? (
        <p className="rounded-xl border-2 border-red-900/20 bg-red-50 px-4 py-3 text-base font-semibold text-red-950" role="alert">
          {error}
        </p>
      ) : null}

      <div>
        {!hydrated ? (
          <p className="py-8 text-base text-earth">Loading…</p>
        ) : filtered.length === 0 ? (
          <p className="py-8 text-base text-earth">No matches.</p>
        ) : (
          <ul className="divide-y divide-earth/15 border-y border-earth/15">
            {filtered.map((r) => {
              const when = formatAdminDateTimeParts(r.createdAt);
              return (
                <li key={r.id} className="space-y-3 py-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-display text-xl font-bold text-deep">{r.fullName}</p>
                      {r.nickname ? (
                        <p className="mt-1 text-base text-earth">Known as {r.nickname}</p>
                      ) : null}
                    </div>
                    <div className="rounded-xl bg-parchment-muted/70 px-3 py-2 text-right">
                      <p className="text-base font-semibold text-deep">{when.date}</p>
                      <p className="mt-0.5 text-sm text-earth">{when.time}</p>
                    </div>
                  </div>

                  <div className="space-y-1 text-base text-earth">
                    <p className="break-words">
                      {[r.email, r.phone].filter(Boolean).join(" · ") || "No email or phone"}
                    </p>
                    <p>
                      <span className="font-semibold text-deep">{formatKindLabel(r.kind)}</span>
                      {" · "}
                      <span className="font-semibold text-deep">{formatAmountCell(r)}</span>
                      {" · Year "}
                      {r.membershipYear ?? "—"}
                    </p>
                    {r.message?.trim() ? (
                      <p className="break-words text-earth/85">Note: {r.message}</p>
                    ) : null}
                  </div>

                  {canEdit ? (
                    <button
                      type="button"
                      disabled={deletingId === r.id}
                      onClick={() => void onDelete(r)}
                      className="inline-flex min-h-12 items-center justify-center rounded-xl border-2 border-red-900/20 bg-red-50 px-4 text-base font-semibold text-red-950 transition hover:border-red-900/40 disabled:opacity-50"
                    >
                      {deletingId === r.id ? "Deleting…" : "Delete this submission"}
                    </button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}

        <p className="mt-4 text-sm text-earth/75">
          Showing {filtered.length} of {rows.length}. Tap Refresh list for new entries.
        </p>
      </div>
    </div>
  );
}
