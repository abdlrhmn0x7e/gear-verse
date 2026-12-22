import { app } from "#server/application/index.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async () => ({
  reviews: await app.admin.reviews.queries.findAll(),
});
