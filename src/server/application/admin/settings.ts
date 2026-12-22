import { AppError } from "#lib/errors/app-error.ts";
import {
  defaultStoreSettings,
  splitEmails,
  type UpdateStoreSettingsInput,
} from "#lib/schemas/entities/store-settings.ts";
import { tryCatch } from "#lib/utils/try-catch.ts";
import {
  defaultOrderMessageTemplates,
  withDefaultTemplates,
} from "#lib/order-message.ts";
import { defaultReviewMessageTemplates } from "#lib/reviews/review-message.ts";
import { data } from "#server/data-access/index.ts";
import { isUndefinedTable } from "#server/data-access/common/errors.ts";
import { invalidateCache } from "#server/actions/cache.ts";

export const _settings = {
  queries: {
    /**
     * The saved settings, or the defaults before the first save. `ready` is
     * false while the table itself is missing, so the page can say why saving
     * won't work yet instead of failing to load.
     */
    get: async () => {
      const { data: row, error } = await tryCatch(
        data.admin.settings.queries.find(),
      );

      if (error) {
        if (isUndefinedTable(error)) {
          return {
            ...defaultStoreSettings,
            orderNotificationEmails: [] as string[],
            orderMessageTemplates: defaultOrderMessageTemplates,
            reviewMessageTemplates: defaultReviewMessageTemplates,
            ready: false,
          };
        }
        throw new AppError(
          "Could not load store settings",
          "INTERNAL",
          undefined,
          error,
        );
      }

      return {
        ...(row ?? {
          ...defaultStoreSettings,
          orderNotificationEmails: [] as string[],
        }),
        orderMessageTemplates: withDefaultTemplates(row?.orderMessageTemplates),
        reviewMessageTemplates:
          row?.reviewMessageTemplates ?? defaultReviewMessageTemplates,
        ready: true,
      };
    },
  },

  mutations: {
    update: async (input: UpdateStoreSettingsInput) => {
      const { data: row, error } = await tryCatch(
        data.admin.settings.mutations.upsert({
          ...input,
          orderNotificationEmails: splitEmails(input.orderNotificationEmails),
        }),
      );

      if (error) {
        throw new AppError(
          isUndefinedTable(error)
            ? "The store settings table hasn't been created yet"
            : "Could not save store settings",
          "INTERNAL",
          undefined,
          error,
        );
      }

      // the next storefront request waits for fresh settings instead of
      // serving stale
      await invalidateCache("store-settings");

      return {
        ...row,
        orderMessageTemplates: withDefaultTemplates(row.orderMessageTemplates),
        reviewMessageTemplates:
          row.reviewMessageTemplates ?? defaultReviewMessageTemplates,
        ready: true,
      };
    },
  },
};
