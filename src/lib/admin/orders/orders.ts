import type { OrdersGetPageInput } from "#lib/schemas/contracts/admin/orders.ts";
import type { RouterOutput } from "#lib/trpc.ts";
import { toOrdersFilter } from "../list-queries.ts";

export type OrderRow =
  RouterOutput["admin"]["orders"]["queries"]["getPage"]["data"][number];
export type OrderDetails =
  RouterOutput["admin"]["orders"]["queries"]["findDetailsById"];

/** The list's first page and each one after, as legacy loaded them. */
export function ordersInput(
  filters: Parameters<typeof toOrdersFilter>[0],
): OrdersGetPageInput {
  return { pageSize: 15, filters: toOrdersFilter(filters) };
}

export const ordersKey = (input: OrdersGetPageInput) =>
  ["admin", "orders", "getPage", input] as const;

export const presetCountsKey = ["admin", "orders", "getPresetCounts"] as const;

export const orderDetailsKey = (id: number) =>
  ["admin", "orders", "findDetailsById", { id }] as const;
