import { cookies } from "next/headers";
import { MembershipRecordsPanel } from "@/components/admin/MembershipRecordsPanel";
import { membershipAdminRole } from "@/lib/memberships/adminCookie";
import { supabaseServiceConfigured } from "@/lib/supabase/service";

export default async function MembershipsAdminPage() {
  const jar = await cookies();
  const role = membershipAdminRole(jar);
  const canEdit = role === "edit";
  const persistToSupabase = supabaseServiceConfigured();

  return (
    <MembershipRecordsPanel canEdit={canEdit} persistToSupabase={persistToSupabase} />
  );
}
