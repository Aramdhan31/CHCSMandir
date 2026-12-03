import Link from "next/link";
import type { ReactNode } from "react";
import { site } from "@/content/site";

export type AdminNavItem = {
  href: string;
  label: string;
};

const linkClass =
  "inline-flex min-h-10 shrink-0 items-center justify-center rounded-lg px-3 py-2 text-sm font-semibold text-gold/95 transition hover:bg-parchment/10 hover:text-parchment";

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
  return (
    <div className="min-h-screen bg-parchment bg-grain text-ink">
      <header className="sticky top-0 z-40 border-b border-gold/25 bg-deep/95 text-parchment pt-[env(safe-area-inset-top,0px)]">
        <div className={`mx-auto ${maxWidthClass} px-3 py-3 sm:px-6 sm:py-4`}>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-display text-[0.65rem] font-semibold uppercase tracking-wide text-gold sm:text-xs">
                {site.nameShort} — committee
              </p>
              <h1 className="font-display text-lg font-bold leading-tight sm:text-2xl">{title}</h1>
            </div>
          </div>
          <nav
            aria-label="Admin"
            className="-mx-3 mt-3 flex gap-1 overflow-x-auto px-3 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {nav.map((item) => (
              <Link key={item.href + item.label} href={item.href} className={linkClass}>
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <div className={`mx-auto ${maxWidthClass} px-3 py-4 sm:px-6 sm:py-8`}>{children}</div>
    </div>
  );
}
