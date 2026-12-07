import { inventoryQuery } from "#lib/admin/list-queries.ts";
import { parseQuery } from "#lib/query-params.ts";
import { app } from "#server/application/index.ts";
import { inventoryInput } from "./inventory.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ url }) => {
  const input = inventoryInput(parseQuery(inventoryQuery, url.searchParams));
  return {
    input,
    page: await app.admin.inventoryItems.queries.getPage(input),
  };
};
