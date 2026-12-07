import { app } from "#server/application/index.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async () => {
  const [categories, attributes, connections] = await Promise.all([
    app.admin.categories.queries.findRoots(),
    app.admin.attributes.queries.getAll(),
    app.admin.attributes.queries.getAllConnections(),
  ]);
  return { categories, attributes, connections };
};
