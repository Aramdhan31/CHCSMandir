import type { Metadata } from "next";
import { AdminChrome } from "@/components/admin/AdminChrome";

export const metadata: Metadata = {
  title: "Events admin",
  robots: { index: false, follow: false },
};

export default function AdminEventsLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <AdminChrome
      title="Events"
      nav={[
        { href: "/admin/membership", label: "Membership" },
        { href: "/admin", label: "Home" },
        { href: "/admin/logout", label: "Log out" },
        { href: "/", label: "Site" },
      ]}
    >
      {children}
    </AdminChrome>
  );
}
