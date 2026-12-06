import type { InventoryItemsGetPageInput } from "#lib/schemas/contracts/admin/inventory-items.ts";
import { data } from "#server/data-access/index.ts";
import { paginate } from "../helpers/pagination";
import { tryCatch } from "#lib/utils/try-catch.ts";
import { AppError } from "#lib/errors/app-error.ts";
import type { UpdateManyInventoryItemsInput } from "#lib/schemas/entities/inventory-item.ts";
import { invalidateProducts } from "#server/actions/cache.ts";

export const _inventoryItems = {
  queries: {
    getPage: async (input: InventoryItemsGetPageInput) => {
      const { data: inventoryItems, error } = await tryCatch(
        paginate({ input, getPage: data.admin.inventoryItems.queries.getPage }),
      );
      if (error) {
        throw new AppError(
          "Failed to get inventory items",
          "INTERNAL",
          undefined,
          error,
        );
      }

      return inventoryItems;
    },
  },

  mutations: {
    async updateMany(input: UpdateManyInventoryItemsInput) {
      const { data: updatedItems, error } = await tryCatch(
        data.admin.inventoryItems.mutations.updateMany(input.inventory),
      );
      if (error) {
        throw new AppError(
          "Failed to update inventory item",
          "INTERNAL",
          undefined,
          error,
        );
      }

      await invalidateProducts(updatedItems.map((item) => item.productId));

      return updatedItems;
    },
  },
};
