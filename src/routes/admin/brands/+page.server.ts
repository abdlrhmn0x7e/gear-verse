import { app } from "#server/application/index.ts";
import { brandsInput } from "./brands.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async () => ({
  brands: await app.admin.brands.queries.getPage(brandsInput),
});
