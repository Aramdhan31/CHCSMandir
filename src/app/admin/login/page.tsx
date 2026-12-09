import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AdminChrome } from "@/components/admin/AdminChrome";
import { UnifiedAdminLoginForm } from "@/components/admin/UnifiedAdminLoginForm";
import { site } from "@/content/site";

type Props = {
  searchParams: Promise<{ next?: string }>;
};

function safeNextFromSearch(raw: string | undefined): string {
  if (!raw) return "/admin";
  const t = raw.trim();
  if (!t.startsWith("/") || t.startsWith("//")) return "/admin";
  if (!t.startsWith("/admin")) return "/admin";
  if (t === "/admin" || t === "/admin/") return "/admin";
  if (t.startsWith("/admin/events")) return t;
  if (t === "/admin/memberships" || t.startsWith("/admin/memberships/")) {
    return `/admin/membership${t.slice("/admin/memberships".length)}`;
  }
  if (t.startsWith("/admin/membership")) return t;
  return "/admin";
}

function signInHeading(nextPath: string): string {
  if (nextPath.startsWith("/admin/events")) return "Sign in to Events";
  if (nextPath.startsWith("/admin/membership")) return "Sign in to Membership";
  return "Sign in";
}

function signInIntro(nextPath: string): ReactNode {
  if (nextPath.startsWith("/admin/events")) {
    return (
      <>
        For <strong className="text-deep">committee use only</strong>. Enter the PIN you were given
        for <strong className="text-deep">events</strong>, then you will return to the Events admin
        page to add or change what visitors see on the main site.
      </>
    );
  }
  if (nextPath.startsWith("/admin/membership")) {
    return (
      <>
        For <strong className="text-deep">committee use only</strong>. Enter the PIN you were given
        for <strong className="text-deep">membership</strong>, then you will return to the
        membership page.
      </>
    );
  }
  return (
    <>
      For <strong className="text-deep">committee use only</strong>. Enter the PIN you were given.
      You can then open Events or Membership.
    </>
  );
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const sp = await searchParams;
  const nextPath = safeNextFromSearch(sp.next);
  const segment = nextPath.startsWith("/admin/events")
    ? "Events"
    : nextPath.startsWith("/admin/membership")
      ? "Membership"
      : "Committee";
  return {
    title: `${site.nameShort} — ${segment} sign-in`,
    robots: { index: false, follow: false },
  };
}

export default async function AdminLoginPage({ searchParams }: Props) {
  const sp = await searchParams;
  const nextPath = safeNextFromSearch(sp.next);
  const isDev = process.env.NODE_ENV === "development";

  return (
    <AdminChrome
      title={signInHeading(nextPath)}
      nav={[{ href: "/", label: "Site" }]}
    >
      <div className="space-y-5 sm:rounded-2xl sm:border-2 sm:border-gold/25 sm:bg-white/90 sm:p-8 sm:shadow-sm">
        <p className="text-sm leading-relaxed text-earth sm:text-base">{signInIntro(nextPath)}</p>
        {isDev ? (
          <p className="rounded-xl border border-amber-200/80 bg-amber-50/90 px-3 py-2.5 text-sm text-amber-950">
            <strong className="font-semibold">Local development:</strong> PIN setup is in{" "}
            <code className="text-xs">.env.example</code>.
          </p>
        ) : null}
        <UnifiedAdminLoginForm nextPath={nextPath} />
      </div>
    </AdminChrome>
  );
}
