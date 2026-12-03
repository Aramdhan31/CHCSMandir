import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminChrome } from "@/components/admin/AdminChrome";
import { canManageEventsAdmin } from "@/lib/admin/eventsAccess";
import {
  MEMBERSHIPS_ADMIN_COOKIE,
  parseMembershipsRole,
} from "@/lib/memberships/adminCookie";

export const metadata: Metadata = {
  title: "Committee admin",
  robots: { index: false, follow: false },
};

export default async function AdminHubPage() {
  const jar = await cookies();
  const eventsOk = canManageEventsAdmin(jar);
  const memRole = parseMembershipsRole(jar.get(MEMBERSHIPS_ADMIN_COOKIE)?.value);

  // For now, the admin flow is "events-first": once signed in for events, go straight there.
  if (eventsOk) redirect("/admin/events");

  // Keep memberships code/routes for later, but hide from the admin home UI for now.
  const showMemberships = false;

  return (
    <AdminChrome
      title="Admin home"
      nav={[
        { href: "/admin/logout", label: "Log out" },
        { href: "/", label: "Site" },
      ]}
    >
      <div className="space-y-4 sm:space-y-6">
        <p className="text-sm leading-relaxed text-earth sm:text-base">
          Choose a section. Sized for phone use.
        </p>

        <div className="grid gap-3 sm:gap-4">
          <section className="border-y border-earth/15 py-4 sm:rounded-2xl sm:border-2 sm:border-gold/30 sm:bg-white/90 sm:p-6 sm:shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-deep sm:text-2xl">Events</h2>
              {eventsOk ? (
                <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-950">
                  Signed in
                </span>
              ) : null}
            </div>
            <p className="mt-2 text-sm leading-relaxed text-earth">
              Highlighted dates on the public site, optional photos.
            </p>
            {memRole === "view" && !eventsOk ? (
              <p className="mt-2 text-sm leading-snug text-earth/90">
                Your current sign-in is <strong className="text-deep">memberships view-only</strong>. To
                edit events, use <strong className="text-deep">Sign in for events</strong> with a PIN
                that includes events access (or the full committee PIN).
              </p>
            ) : null}
            {eventsOk ? (
              <Link
                href="/admin/events"
                className="mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-gold px-5 text-base font-bold text-deep transition hover:bg-saffron"
              >
                Open events admin
              </Link>
            ) : (
              <Link
                href="/admin/login?next=/admin/events"
                className="mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-xl border-2 border-gold/60 bg-white px-5 text-base font-bold text-deep transition hover:border-gold hover:bg-amber-50/80"
              >
                Sign in for events
              </Link>
            )}
          </section>

          {showMemberships ? (
            <section className="border-y border-earth/15 py-4 sm:rounded-2xl sm:border-2 sm:border-gold/30 sm:bg-white/90 sm:p-6 sm:shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-deep sm:text-2xl">Memberships</h2>
                {memRole === "edit" ? (
                  <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-950">
                    Edit access
                  </span>
                ) : memRole === "view" ? (
                  <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-semibold text-sky-950">
                    View only
                  </span>
                ) : (
                  <span className="rounded-full bg-earth/10 px-2.5 py-0.5 text-xs font-semibold text-earth">
                    Not signed in
                  </span>
                )}
              </div>
              <p className="mt-2 text-sm leading-relaxed text-earth">
                Yearly membership payment lines, CSV import/export.
              </p>
              {memRole ? (
                <Link
                  href="/admin/memberships"
                  className="mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-gold px-5 text-base font-bold text-deep transition hover:bg-saffron"
                >
                  Open membership admin
                </Link>
              ) : (
                <Link
                  href="/admin/login?next=/admin/memberships"
                  className="mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-xl border-2 border-gold/60 bg-white px-5 text-base font-bold text-deep transition hover:border-gold hover:bg-amber-50/80"
                >
                  Sign in for memberships
                </Link>
              )}
            </section>
          ) : null}
        </div>
      </div>
    </AdminChrome>
  );
}
