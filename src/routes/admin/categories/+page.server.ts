import { app } from "#server/application/index.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async () => ({
  categories: await app.admin.categories.queries.findAll(),
});
