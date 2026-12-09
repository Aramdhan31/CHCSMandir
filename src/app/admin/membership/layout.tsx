import type { Metadata } from "next";
import { AdminChrome } from "@/components/admin/AdminChrome";

export const metadata: Metadata = {
  title: "Membership admin",
  robots: { index: false, follow: false },
};

export default function AdminMembershipsLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <AdminChrome
      title="Yearly memberships"
      maxWidthClass="max-w-6xl"
      nav={[
        { href: "/admin/membership", label: "Members" },
        { href: "/admin/membership/online", label: "Online" },
        { href: "/admin/events", label: "Events" },
        { href: "/admin", label: "Home" },
        { href: "/admin/logout", label: "Log out" },
        { href: "/", label: "Site" },
      ]}
    >
      {children}
    </AdminChrome>
  );
}
