import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/content/site";

export const metadata: Metadata = {
  title: "Membership admin",
  robots: { index: false, follow: false },
};

const navLinkClass =
  "inline-flex min-h-11 w-full items-center justify-center rounded-full border-2 border-gold/50 px-4 py-2.5 text-sm font-semibold text-gold transition hover:border-gold hover:text-parchment sm:w-auto sm:min-h-0 sm:text-base";

export default function AdminMembershipsLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="min-h-screen bg-parchment bg-grain text-ink">
      <header className="border-b border-gold/25 bg-deep/95 text-parchment">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-6">
          <div className="min-w-0">
            <p className="font-display text-xs font-semibold uppercase tracking-wide text-gold sm:text-sm">
              {site.nameShort} — committee
            </p>
            <h1 className="font-display text-xl font-bold leading-tight sm:text-3xl">
              Yearly memberships
            </h1>
          </div>
          <nav
            aria-label="Memberships admin"
            className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:shrink-0 sm:flex-wrap sm:justify-end"
          >
            <Link href="/admin/memberships" className={navLinkClass}>
              Members
            </Link>
            <Link href="/admin/memberships/online" className={navLinkClass}>
              Online
            </Link>
            <Link href="/admin" className={navLinkClass}>
              Admin home
            </Link>
            <Link href="/" className={navLinkClass}>
              ← Site
            </Link>
          </nav>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-3 py-6 sm:px-6 sm:py-8">{children}</div>
    </div>
  );
}
