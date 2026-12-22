import { hasReceivedItems } from "#lib/orders/review-links.ts";
import { data } from "#server/data-access/index.ts";
import { paginate } from "../helpers/pagination";
import { confirmationsById } from "../helpers/order-message";
import { getDashboardWindow } from "../helpers/dashboard-range";
import { AppError } from "#lib/errors/app-error.ts";
import type {
  OrdersFilter,
  OrdersGetPageInput,
} from "#lib/schemas/contracts/admin/orders.ts";
import { orderPresets, type OrderPresetId } from "#lib/orders/presets.ts";
import type { OrderListFilters } from "#server/data-access/admin/orders.ts";

type OrdersFilterInput = Partial<OrdersFilter>;
import type {
  CreateFullOrderInput,
  SetOrderItemStatusInput,
  UpdateFullOrderInput,
} from "#lib/schemas/entities/index.ts";
import { tryCatch } from "#lib/utils/try-catch.ts";
import { invalidateCache, invalidateProducts } from "#server/actions/cache.ts";

const EMPTY_ORDER_MESSAGE =
  "An order needs at least one item. Cancel the order instead.";

/** An order may only ship to one of its own customer's addresses. */
async function assertAddressBelongsToUser(addressId: number, userId: number) {
  const ownerId = await data.admin.addresses.queries.findOwnerId(addressId);

  if (ownerId === undefined) {
    throw new AppError("That address doesn't exist", "BAD_REQUEST");
  }

  if (ownerId !== userId) {
    throw new AppError(
      "That address belongs to a different customer. Pick one of this customer's addresses.",
      "BAD_REQUEST",
    );
  }
}

/** The list's filters for the data layer: "placed" becomes the Cairo-time instant its window starts. */
function toListFilters({ placed, ...filters }: OrdersFilterInput = {}) {
  return {
    ...filters,
    placedSince: placed ? getDashboardWindow(placed).start : undefined,
  };
}

export const _orders = {
  queries: {
    getPage: async ({ filters, ...input }: OrdersGetPageInput) => {
      const page = await paginate({
        input: { ...input, filters: toListFilters(filters) },
        getPage: data.admin.orders.queries.getPage,
      });
      const confirmations = await confirmationsById(
        page.data.map((order) => order.id),
      );

      return {
        ...page,
        data: page.data.map((order) => ({
          ...order,
          confirmation: confirmations.get(order.id) ?? null,
        })),
      };
    },

    /** How many orders each preset tab holds, ignoring the search box. */
    getPresetCounts: () => {
      return data.admin.orders.queries.countMatching(
        Object.fromEntries(
          orderPresets.map((preset) => [
            preset.id,
            toListFilters({
              status: preset.filters.status ?? undefined,
              placed: preset.filters.placed ?? undefined,
            }),
          ]),
        ) as Record<OrderPresetId, Omit<OrderListFilters, "search">>,
      );
    },

    getCount: async () => {
      return data.admin.orders.queries.getCount();
    },

    findById: async (id: number) => {
      const order = await data.admin.orders.queries.findById(id);

      if (!order) {
        throw new AppError("Order not found", "NOT_FOUND");
      }

      return order;
    },

    findDetailsById: async (id: number) => {
      const [order, confirmations] = await Promise.all([
        data.admin.orders.queries.findDetailsById(id),
        confirmationsById([id]),
      ]);

      if (!order) {
        throw new AppError("Order not found", "NOT_FOUND");
      }

      const reviewProducts =
        order.user && hasReceivedItems(order)
          ? await data.public.orders.queries.orderReviewProducts(
              order.user.id,
              id,
            )
          : [];
      return {
        ...order,
        reviewProducts,
        confirmation: confirmations.get(id) ?? null,
      };
    },
  },

  mutations: {
    create: async (input: CreateFullOrderInput) => {
      const { items, ...order } = input;
      if (items.length === 0) {
        throw new AppError("An order needs at least one item.", "BAD_REQUEST");
      }
      if (order.createdAt && order.createdAt > new Date()) {
        throw new AppError(
          "The order date can't be in the future.",
          "BAD_REQUEST",
        );
      }
      await assertAddressBelongsToUser(order.addressId, order.userId);

      const { data: newOrder, error } = await tryCatch(
        data.admin.orders.mutations.create(order, items),
      );
      if (error) {
        throw new AppError("Failed to create order", "INTERNAL", {
          cause: error,
        });
      }

      await invalidateProducts(items.map((item) => item.productId));
      return newOrder;
    },

    update: async (input: UpdateFullOrderInput & { id: number }) => {
      const { id, items, addressEdit, ...order } = input;
      if (items?.length === 0) {
        throw new AppError(EMPTY_ORDER_MESSAGE, "BAD_REQUEST");
      }

      // the form only sends dirty fields, so check the address against the
      // order's current customer unless the customer is changing too
      if (order.userId !== undefined || order.addressId !== undefined) {
        const current = await data.admin.orders.queries.findOwnership(id);
        if (!current) {
          throw new AppError("Order not found", "NOT_FOUND");
        }

        await assertAddressBelongsToUser(
          order.addressId ?? current.addressId,
          order.userId ?? current.userId,
        );
      }

      const { data: updatedOrder, error } = await tryCatch(
        data.admin.orders.mutations.update(id, order, items, addressEdit),
      );
      if (error) {
        if (error instanceof AppError) throw error;
        console.error("ERROR: ", error);
        throw new AppError("Failed to update order", "INTERNAL", {
          cause: error,
        });
      }

      if (items) {
        await invalidateProducts(items.map((item) => item.productId));
      }
      // a review counts as a verified purchase once its order is delivered
      await invalidateCache("reviews");
      return updatedOrder;
    },

    setItemStatus: async ({ id, status }: SetOrderItemStatusInput) => {
      const item = await data.admin.orders.mutations.setItemStatus(id, status);
      if (!item) {
        throw new AppError(
          "Only items on an order with a backordered item can have their own status.",
          "BAD_REQUEST",
        );
      }
      await invalidateCache("reviews");
      return item;
    },

    delete: async (id: number) => {
      const { data: deleted, error } = await tryCatch(
        data.admin.orders.mutations.delete(id),
      );
      if (error) {
        throw new AppError("Failed to delete order", "INTERNAL", {
          cause: error,
        });
      }
      await invalidateProducts(deleted.map((item) => item.productId));

      return { id };
    },
  },
};
