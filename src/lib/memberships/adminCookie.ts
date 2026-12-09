import { EVENTS_ADMIN_COOKIE, isEventsAdmin } from "@/lib/events/adminCookie";

/** HttpOnly session for membership admin routes (set after PIN check). Value = role. */
export const MEMBERSHIPS_ADMIN_COOKIE = "chcs_memberships_admin";

export type MembershipsAdminRole = "view" | "edit";

export const MEMBERSHIP_COOKIE_VIEW = "view";
export const MEMBERSHIP_COOKIE_EDIT = "edit";
/** Older deployments stored `"1"` for full access — still accepted as edit. */
export const MEMBERSHIP_COOKIE_LEGACY_EDIT = "1";

export function parseMembershipsRole(
  value: string | undefined,
): MembershipsAdminRole | null {
  if (!value) return null;
  if (value === MEMBERSHIP_COOKIE_VIEW) return "view";
  if (value === MEMBERSHIP_COOKIE_EDIT || value === MEMBERSHIP_COOKIE_LEGACY_EDIT) {
    return "edit";
  }
  return null;
}

type CookieGetter = {
  get(name: string): { value?: string } | undefined;
};

/**
 * Committee sign-in for events is enough to open membership.
 * A membership view-only cookie stays view-only when there is no events session.
 */
export function membershipAdminRole(cookies: CookieGetter): MembershipsAdminRole | null {
  if (isEventsAdmin(cookies.get(EVENTS_ADMIN_COOKIE)?.value)) return "edit";
  return parseMembershipsRole(cookies.get(MEMBERSHIPS_ADMIN_COOKIE)?.value);
}
