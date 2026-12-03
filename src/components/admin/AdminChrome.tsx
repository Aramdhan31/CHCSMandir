import Link from "next/link";
import type { ReactNode } from "react";
import { site } from "@/content/site";

export type AdminNavItem = {
  href: string;
  label: string;
};

const linkClass =
  "inline-flex min-h-12 shrink-0 items-center justify-center rounded-xl px-4 py-2.5 text-base font-semibold text-gold transition hover:bg-parchment/10 hover:text-parchment";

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
        <div className={`mx-auto ${maxWidthClass} px-4 py-3.5 sm:px-6 sm:py-4`}>
          <div className="min-w-0">
            <p className="font-display text-xs font-semibold uppercase tracking-wide text-gold sm:text-sm">
              {site.nameShort} — committee
            </p>
            <h1 className="font-display text-2xl font-bold leading-tight sm:text-3xl">{title}</h1>
          </div>
          <nav
            aria-label="Admin"
            className="-mx-4 mt-3 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {nav.map((item) => (
              <Link key={item.href + item.label} href={item.href} className={linkClass}>
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <div className={`mx-auto ${maxWidthClass} px-4 py-5 sm:px-6 sm:py-8`}>{children}</div>
    </div>
  );
}
