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
        { href: "/admin/memberships", label: "Members" },
        { href: "/admin/memberships/online", label: "Online" },
        { href: "/admin", label: "Home" },
        { href: "/admin/logout", label: "Log out" },
        { href: "/", label: "Site" },
      ]}
    >
      {children}
    </AdminChrome>
  );
}
