/**
 * The URL state of the admin lists that more than one section reads, ported from `app/admin/_hooks`. Pass a schema to
 * `queryState` in a component, or to `parseQuery` in a load function, so both read the same values.
 */
import type { QueryClient } from "@tanstack/svelte-query";
import { arabicStatuses } from "#lib/arabic.ts";
import { orderStatuses } from "#lib/components/admin/order-status.ts";
import {
  arrayOf,
  boolean,
  integer,
  oneOf,
  string,
  type QueryValues,
} from "#lib/query-params.ts";
import type { OrdersFilter } from "#lib/schemas/contracts/admin/orders.ts";
import type { DashboardRange } from "#server/application/helpers/dashboard-range.ts";

// spelled out because the server module can't reach the browser; the type keeps the two lists in step
const dashboardRanges = [
  "today",
  "7d",
  "30d",
] as const satisfies readonly DashboardRange[];

export const productsQuery = {
  /** The product the drawer shows. */
  id: integer,
  title: string,
  slug: string,
  brands: arrayOf(integer),
  categories: arrayOf(integer),
  arabic: arrayOf(oneOf(arabicStatuses)),
};

export const ordersQuery = {
  search: string,
  /** The order the drawer shows. */
  orderId: integer,
  /** The order being edited. */
  editId: integer,
  status: oneOf(orderStatuses),
  placed: oneOf(dashboardRanges),
  /** Whether the create-order drawer is open. */
  create: boolean,
};

export const inventoryQuery = {
  inventorySearch: string,
};

/** The orders list's filters. The page's load and the table must build the same query key from it. */
export function toOrdersFilter({
  search,
  status,
  placed,
}: Pick<QueryValues<typeof ordersQuery>, "search" | "status" | "placed">) {
  return {
    search: search ?? undefined,
    status: status ?? undefined,
    placed: placed ?? undefined,
  } satisfies Partial<OrdersFilter>;
}

/**
 * Refetches everything an order change can move: the order lists and details, stock (orders reserve it and cancelling
 * restocks), the dashboard's queue and totals, each user's order count, and which items can be reviewed.
 */
export function refreshOrderViews(queryClient: QueryClient) {
  return Promise.all(
    ["orders", "inventoryItems", "dashboard", "users", "reviews"].map(
      (router) =>
        queryClient.invalidateQueries({ queryKey: ["admin", router] }),
    ),
  );
}
