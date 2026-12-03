"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  deleteOnlinePaymentIntentAction,
  listOnlinePaymentIntentsAction,
  type OnlinePaymentIntent,
} from "@/app/admin/memberships/onlinePaymentIntentsActions";

function formatDateTime(iso: string) {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return iso;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(t));
}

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
      const data = await listOnlinePaymentIntentsAction();
      setRows(data);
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
    <div className="space-y-6 text-earth sm:space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-4">
        <div className="min-w-0 max-w-2xl">
          <h2 className="font-display text-2xl font-bold text-deep sm:text-3xl">Online memberships</h2>
          <p className="mt-2 text-sm leading-relaxed text-earth">
            Details people enter <strong className="text-deep">before</strong> they are sent to SumUp.
          </p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() => void refresh()}
          className="inline-flex min-h-11 w-full items-center justify-center border-b-2 border-earth/30 px-1 text-sm font-semibold text-deep transition hover:border-gold disabled:opacity-50 sm:w-auto"
        >
          Refresh
        </button>
      </div>

      <div role="search">
        <label className="sr-only" htmlFor="online-search">
          Search
        </label>
        <input
          id="online-search"
          type="search"
          value={search}
          onChange={(ev) => setSearch(ev.target.value)}
          placeholder="Search name, nickname, email, phone, year, note…"
          className="block w-full min-h-12 border-0 border-b border-earth/25 bg-transparent px-0 py-3 text-base text-ink outline-none placeholder:text-earth/45 focus:border-gold"
        />
      </div>

      {error ? (
        <p className="text-sm font-semibold text-red-900" role="alert">
          {error}
        </p>
      ) : null}

      <div>
        {!hydrated ? (
          <p className="py-8 text-sm text-earth">Loading…</p>
        ) : filtered.length === 0 ? (
          <p className="py-8 text-sm text-earth">No matches.</p>
        ) : (
          <ul className="divide-y divide-earth/15 border-y border-earth/15">
            {filtered.map((r) => (
              <li
                key={r.id}
                className="grid gap-3 py-5 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] sm:items-start sm:gap-6"
              >
                <div className="min-w-0">
                  <p className="font-display text-base font-bold text-deep sm:text-lg">{r.fullName}</p>
                  {r.nickname ? (
                    <p className="mt-0.5 text-sm text-earth/80">Known as {r.nickname}</p>
                  ) : null}
                  <p className="mt-2 break-words text-sm text-earth">
                    {[r.email, r.phone].filter(Boolean).join(" · ") || "No email or phone"}
                  </p>
                  {r.message?.trim() ? (
                    <p className="mt-2 break-words text-sm text-earth/80">{r.message}</p>
                  ) : null}
                </div>

                <div className="min-w-0 text-sm text-earth">
                  <p>{formatKindLabel(r.kind)}</p>
                  <p className="mt-1 break-words font-semibold text-deep">{formatAmountCell(r)}</p>
                  <p className="mt-1 text-earth/75">
                    Year {r.membershipYear ?? "—"}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 sm:flex-col sm:items-end sm:gap-2">
                  <p className="text-sm text-earth/75">
                    {formatDateTime(r.createdAt)}
                  </p>
                  {canEdit ? (
                    <button
                      type="button"
                      disabled={deletingId === r.id}
                      onClick={() => void onDelete(r)}
                      className="inline-flex min-h-11 items-center justify-center px-1 text-sm font-semibold text-red-900/80 underline-offset-2 transition hover:text-red-950 hover:underline disabled:opacity-50"
                    >
                      {deletingId === r.id ? "Deleting…" : "Delete"}
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}

        <p className="mt-4 text-xs text-earth/70">
          Showing {filtered.length} of {rows.length} · new entries appear after refresh
        </p>
      </div>
    </div>
  );
}
