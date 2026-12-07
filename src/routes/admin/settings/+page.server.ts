import { app } from "#server/application/index.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async () => ({
  settings: await app.admin.settings.queries.get(),
});
