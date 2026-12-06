import {
  defaultStoreSettings,
  type StoreSettings,
} from "#lib/schemas/entities/store-settings.ts";
import { tryCatch } from "#lib/utils/try-catch.ts";
import { data } from "#server/data-access/index.ts";
import { isUndefinedTable } from "#server/data-access/common/errors.ts";

export const _settings = {
  queries: {
    /**
     * The saved settings, or the defaults when nothing is saved yet. A missing
     * table also reads as defaults, so the storefront keeps working before the
     * table's migration runs.
     */
    get: async (): Promise<StoreSettings> => {
      const { data: row, error } = await tryCatch(
        data.public.settings.queries.find(),
      );

      if (error) {
        if (isUndefinedTable(error)) return defaultStoreSettings;
        throw error;
      }

      return row ?? defaultStoreSettings;
    },
  },
};
