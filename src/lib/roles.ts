
import type { AdminRole } from "./types";

export interface NavItem {
  href: string;
  label: string;
  roles: AdminRole[]; // which admin roles may open this page
  prefixes?: string[]; // other addresses that belong to the same menu item
}

export const NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", roles: ["SUPER_ADMIN", "ANALYST"] },
  { href: "/applications", label: "Applications", roles: ["SUPER_ADMIN", "VERIFIER"] },
  { href: "/users", label: "Users", roles: ["SUPER_ADMIN", "SUPPORT"] },
  { href: "/restaurants", label: "Restaurants", roles: ["SUPER_ADMIN", "SUPPORT"] },
  { href: "/moderation", label: "Moderation", roles: ["SUPER_ADMIN", "SUPPORT"] },
  { href: "/orders", label: "Orders", roles: ["SUPER_ADMIN", "SUPPORT", "FINANCE"] },
  { href: "/money", label: "Money", roles: ["SUPER_ADMIN", "FINANCE"], prefixes: ["/wallets"] },
  { href: "/staff", label: "Staff", roles: ["SUPER_ADMIN"] },
  { href: "/settings", label: "Settings", roles: ["SUPER_ADMIN"] },
  { href: "/audit", label: "Audit log", roles: ["SUPER_ADMIN"] },
];

export function canSee(role: AdminRole | null | undefined, allowed: AdminRole[]) {
  return !!role && allowed.includes(role);
}

// The menu item that a web address belongs to, for example /users/123 -> Users.
export function itemFor(pathname: string) {
  return NAV.find((item) =>
    [item.href, ...(item.prefixes ?? [])].some((p) => pathname === p || pathname.startsWith(p + "/")),
  );
}

// Where to send someone after login: the first page their role may use.
export function homeFor(role: AdminRole | null | undefined) {
  return NAV.find((item) => canSee(role, item.roles))?.href ?? "/login";
}

// Groups used to show or hide buttons inside pages.
export const FINANCE_ROLES: AdminRole[] = ["SUPER_ADMIN", "FINANCE"];
export const SUPPORT_ROLES: AdminRole[] = ["SUPER_ADMIN", "SUPPORT"];



