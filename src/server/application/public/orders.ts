import { hasReceivedItems } from "#lib/orders/review-links.ts";
import type { OrderAddressEdit } from "#lib/schemas/entities/order.ts";
import { data } from "#server/data-access/index.ts";
import { AppError } from "#lib/errors/app-error.ts";
import { tryCatch } from "#lib/utils/try-catch.ts";
import type { OrdersGetPageInput } from "#lib/schemas/contracts/public/orders.ts";
import { paginate } from "../helpers/pagination";

export const _orders = {
  mutations: {
    editAddress: (id: number, userId: number, edit: OrderAddressEdit) =>
      data.public.orders.mutations.editAddress(id, userId, edit),
  },
  queries: {
    latestReviewProducts: (userId: number) =>
      data.public.orders.queries.orderReviewProducts(userId),

    getPage: async (input: OrdersGetPageInput & { userId: number }) => {
      return paginate({ input, getPage: data.public.orders.queries.getPage });
    },

    findById: async (id: number, userId: number) => {
      const { data: order, error } = await tryCatch(
        data.public.orders.queries.findById(id, userId),
      );

      if (error) {
        throw new AppError("Could not get your order", "INTERNAL", {
          cause: error,
        });
      }

      if (!order) {
        throw new AppError("Order not found", "NOT_FOUND");
      }

      const reviewProducts = hasReceivedItems(order)
        ? await data.public.orders.queries.orderReviewProducts(userId, id)
        : [];
      return { ...order, reviewProducts };
    },
  },
};
