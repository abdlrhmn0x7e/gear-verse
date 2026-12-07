import { parseQuery } from "#lib/query-params.ts";
import { dashboardQuery } from "#lib/admin/dashboard/format.ts";
import { app } from "#server/application/index.ts";
import type { PageServerLoad } from "./$types";

/**
 * Every panel's numbers in one load, so the first paint has them all. The range switch navigates, which runs this
 * again; the page keeps its numbers until the new ones land.
 */
export const load: PageServerLoad = async ({ url, parent }) => {
  const { range } = parseQuery(dashboardQuery, url.searchParams);
  const queries = app.admin.dashboard.queries;
  const [{ user }, revenue, orders, pending, lowStock, topProducts, reviews] =
    await Promise.all([
      parent(),
      queries.revenue(range),
      queries.orders(range),
      queries.pending(),
      queries.lowStock(),
      queries.topProducts(range),
      queries.reviews(range),
    ]);

  return {
    range,
    name: user.name,
    now: new Date(),
    revenue,
    orders,
    pending,
    lowStock,
    topProducts,
    reviews,
  };
};
