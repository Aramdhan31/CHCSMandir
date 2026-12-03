import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AdminChrome } from "@/components/admin/AdminChrome";
import { UnifiedAdminLoginForm } from "@/components/admin/UnifiedAdminLoginForm";
import { site } from "@/content/site";

type Props = {
  searchParams: Promise<{ next?: string }>;
};

function safeNextFromSearch(raw: string | undefined): string {
  if (!raw) return "/admin/events";
  const t = raw.trim();
  if (!t.startsWith("/") || t.startsWith("//")) return "/admin/events";
  if (!t.startsWith("/admin")) return "/admin/events";
  if (t === "/admin" || t === "/admin/") return "/admin/events";
  if (t.startsWith("/admin/events")) return t;
  if (t.startsWith("/admin/memberships")) return t;
  return "/admin/events";
}

function signInHeading(nextPath: string): string {
  if (nextPath.startsWith("/admin/events")) return "Sign in to Events";
  if (nextPath.startsWith("/admin/memberships")) return "Sign in to Memberships";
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
  if (nextPath.startsWith("/admin/memberships")) {
    return (
      <>
        For <strong className="text-deep">committee use only</strong>. Enter the PIN you were given
        for <strong className="text-deep">memberships</strong>, then you will return to the
        membership admin area.
      </>
    );
  }
  return (
    <>
      For <strong className="text-deep">committee use only</strong>. Enter the PIN you were given,
      then you will be taken to the Events admin to add or change what visitors see on the main
      site.
    </>
  );
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const sp = await searchParams;
  const nextPath = safeNextFromSearch(sp.next);
  const segment = nextPath.startsWith("/admin/events")
    ? "Events"
    : nextPath.startsWith("/admin/memberships")
      ? "Memberships"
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
