import { app } from "#server/application/index.ts";
import { ordersQuery } from "#lib/admin/list-queries.ts";
import { ordersInput } from "#lib/admin/orders/orders.ts";
import { parseQuery } from "#lib/query-params.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ url }) => {
  const input = ordersInput(parseQuery(ordersQuery, url.searchParams));
  // the preset tabs render with their counts; the list's first page comes with them
  const [orders, presetCounts] = await Promise.all([
    app.admin.orders.queries.getPage(input),
    app.admin.orders.queries.getPresetCounts(),
  ]);
  return { input, orders, presetCounts };
};
