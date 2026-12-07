import type { StoreSettings } from "#lib/schemas/entities/store-settings.ts";
import { app } from "#server/application/index.ts";
import { cached } from "#server/cache.ts";

export type { StoreSettings };

/**
 * The store's contact details, social links and stock threshold, for any
 * server load. Saving the settings in the admin expires the
 * "store-settings" tag, so a change shows on the next request.
 */
export function getStoreSettings(): Promise<StoreSettings> {
  return cached("store-settings", ["store-settings"], () =>
    app.public.settings.queries.get(),
  );
}
