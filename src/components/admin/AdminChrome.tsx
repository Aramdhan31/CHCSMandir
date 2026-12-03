"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { site } from "@/content/site";

export type AdminNavItem = {
  href: string;
  label: string;
};

const menuLinkClass =
  "flex min-h-14 items-center rounded-xl px-4 text-lg font-semibold text-parchment transition hover:bg-parchment/10";

export function AdminChrome({
  title,
  nav,
  children,
  maxWidthClass = "max-w-3xl",
}: {
  title: string;
  nav: AdminNavItem[];
  children: ReactNode;
  maxWidthClass?: string;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <div className="min-h-screen bg-parchment bg-grain text-ink">
      <header className="sticky top-0 z-40 border-b border-gold/25 bg-deep/95 text-parchment pt-[env(safe-area-inset-top,0px)]">
        <div className={`mx-auto ${maxWidthClass} px-4 py-3 sm:px-6 sm:py-4`}>
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-display text-xs font-semibold uppercase tracking-wide text-gold sm:text-sm">
                {site.nameShort} — committee
              </p>
              <h1 className="font-display text-xl font-bold leading-tight sm:text-3xl">{title}</h1>
            </div>

            <button
              type="button"
              className="flex h-12 w-12 shrink-0 flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-gold/45 bg-parchment/10 text-gold"
              aria-expanded={open}
              aria-controls="admin-nav-menu"
              aria-label={open ? "Close menu" : "Open menu"}
              onClick={() => setOpen((v) => !v)}
            >
              <span
                className={`block h-0.5 w-5 rounded-full bg-current transition-transform ${
                  open ? "translate-y-2 rotate-45" : ""
                }`}
              />
              <span
                className={`block h-0.5 w-5 rounded-full bg-current transition-opacity ${
                  open ? "opacity-0" : ""
                }`}
              />
              <span
                className={`block h-0.5 w-5 rounded-full bg-current transition-transform ${
                  open ? "-translate-y-2 -rotate-45" : ""
                }`}
              />
            </button>
          </div>
        </div>

        {open ? (
          <button
            type="button"
            aria-label="Close menu"
            className="fixed inset-0 z-40 bg-deep/70"
            onClick={() => setOpen(false)}
          />
        ) : null}

        <nav
          id="admin-nav-menu"
          className={`relative z-50 border-t border-gold/20 bg-deep px-4 pb-[max(1rem,env(safe-area-inset-bottom,0px))] pt-2 sm:px-6 ${
            open ? "block" : "hidden"
          }`}
          aria-label="Admin"
        >
          <div className={`mx-auto ${maxWidthClass}`}>
            <ul className="flex flex-col gap-1 py-2">
              {nav.map((item) => (
                <li key={item.href + item.label}>
                  <Link
                    href={item.href}
                    className={menuLinkClass}
                    onClick={() => setOpen(false)}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </nav>
      </header>
      <div className={`mx-auto ${maxWidthClass} px-4 py-5 sm:px-6 sm:py-8`}>{children}</div>
    </div>
  );
}
