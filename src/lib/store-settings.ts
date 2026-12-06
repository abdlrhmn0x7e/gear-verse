import { cacheTag } from "next/cache";
import type { StoreSettings } from "#lib/schemas/entities/store-settings.ts";
import { app } from "#server/application/index.ts";

export type { StoreSettings };

/**
 * The store's contact details, social links and stock threshold, for any
 * server component. Saving the settings in the admin expires the
 * "store-settings" tag, so a change shows on the next request.
 */
export async function getStoreSettings(): Promise<StoreSettings> {
  "use cache";

  cacheTag("store-settings");

  return app.public.settings.queries.get();
}
