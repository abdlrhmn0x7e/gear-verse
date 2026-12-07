import CircleCheckIcon from "~icons/lucide/circle-check";
import CircleSlashIcon from "~icons/lucide/circle-slash";
import ShieldUserIcon from "~icons/lucide/shield-user";
import UserIcon from "~icons/lucide/user";
import {
  integer,
  oneOf,
  sortBy,
  string,
  type QueryValues,
} from "#lib/query-params.ts";
import {
  userRoles,
  userStatuses,
  type UsersGetManagePageInput,
} from "#lib/schemas/contracts/admin/users.ts";
import type { RouterOutput } from "#lib/trpc.ts";

export type UserRow =
  RouterOutput["admin"]["users"]["queries"]["getManagePage"]["data"][number];

export const usersQuery = {
  search: string.default(""),
  role: oneOf(userRoles),
  status: oneOf(userStatuses),
  /** The user whose orders the drawer shows. */
  ordersOf: integer,
  sort: sortBy(["name", "orderCount", "createdAt", "lastActiveAt"]),
  page: integer.default(1),
};

/**
 * The server filters by search, role and status; the browser sorts and pages.
 * shortcut: loads every matching user (30 today); move sort and paging to the procedure past a few thousand.
 */
export function usersInput({
  search,
  role,
  status,
}: QueryValues<typeof usersQuery>): UsersGetManagePageInput {
  return {
    pageSize: 1000,
    filters: {
      search: search.trim() || undefined,
      role: role ?? undefined,
      status: status ?? undefined,
    },
  };
}

export const usersKey = (input: UsersGetManagePageInput) =>
  ["admin", "users", "getManagePage", input] as const;

export const userRoleMap = {
  user: { label: "Customer", icon: UserIcon },
  admin: { label: "Admin", icon: ShieldUserIcon },
} as const;

export const userStatusMap = {
  active: { label: "Active", icon: CircleCheckIcon },
  banned: { label: "Banned", icon: CircleSlashIcon },
} as const;
