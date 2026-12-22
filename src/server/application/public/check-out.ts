import { waitUntil } from "cloudflare:workers";
import { AppError } from "#lib/errors/app-error.ts";
import type { CreateAddressInput } from "#lib/schemas/entities/address.ts";
import type {
  CreateOrderInput,
  CreateOrderItemInput,
} from "#lib/schemas/entities/order.ts";
import { tryCatch } from "#lib/utils/try-catch.ts";
import { invalidateProducts } from "#server/actions/cache.ts";
import { data } from "#server/data-access/index.ts";
import { sendOrderPlacedEmail } from "#server/emails/order-placed.ts";

export const _checkout = {
  queries: {
    getAddresses: async ({ userId }: { userId: number }) => {
      const { data: addresses, error } = await tryCatch(
        data.public.addresses.queries.findAll({
          userId,
        }),
      );
      if (error || !addresses) {
        throw new AppError("Address not found", "NOT_FOUND", {
          cause: error,
        });
      }

      return addresses;
    },

    isOwnedAddress: async ({
      addressId,
      userId,
    }: {
      addressId: number;
      userId: number;
    }) => {
      const { data: address, error } = await tryCatch(
        data.public.addresses.queries.findOwned({ id: addressId, userId }),
      );
      if (error) {
        throw new AppError("Failed to find address", "INTERNAL", {
          cause: error,
        });
      }

      return address !== null;
    },
  },

  mutations: {
    addAddress: async (input: CreateAddressInput, userId: number) => {
      const { data: address, error } = await tryCatch(
        data.public.addresses.mutations.create({
          userId,
          ...input,
        }),
      );
      if (error || !address) {
        throw new AppError("Failed to add address", "INTERNAL", {
          cause: error,
        });
      }

      return address;
    },

    deleteAddress: async ({ id, userId }: { id: number; userId: number }) => {
      const { data: address, error } = await tryCatch(
        data.public.addresses.mutations.softDelete({ id, userId }),
      );
      if (error) {
        throw new AppError("Failed to delete address", "INTERNAL", {
          cause: error,
        });
      }
      if (!address) {
        throw new AppError("Address not found", "NOT_FOUND");
      }

      return address;
    },

    create: async ({
      cartId,
      input,
      items,
    }: {
      cartId: number;
      /** a saved address id, or a new address saved in the same transaction */
      input: Omit<CreateOrderInput, "addressId"> & {
        address: number | CreateAddressInput;
      };
      items: (CreateOrderItemInput & {
        allowBackorder: boolean;
        comingSoon: boolean;
      })[];
    }) => {
      const { data: order, error } = await tryCatch(
        data.public.orders.mutations.create(input, items, cartId),
      );

      if (error) {
        if (error instanceof AppError) throw error;
        throw new AppError("Failed to create order", "INTERNAL", {
          cause: error,
        });
      }

      // Invalidate product pages and listings to update stock info
      await invalidateProducts(items.map((item) => item.productId));

      // the team's email goes out in the background, so the customer's confirmation never waits for it
      waitUntil(sendOrderPlacedEmail(order.id));

      return order;
    },
  },
};
