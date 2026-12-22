import { orderAddressEditSchema } from "#lib/schemas/entities/order.ts";
import z from "zod";
import { createTRPCRouter, protectedProcedure } from "#server/api/init.ts";
import { tryCatch } from "#lib/utils/try-catch.ts";
import { errorMap } from "../../error-map";
import { ordersGetPageInputSchema } from "#lib/schemas/contracts/public/orders.ts";

export const userOrdersRouter = createTRPCRouter({
  mutations: {
    editAddress: protectedProcedure
      .input(orderAddressEditSchema.extend({ id: z.number().int().positive() }))
      .mutation(async ({ ctx, input: { id, ...edit } }) => {
        const { error } = await tryCatch(
          ctx.app.public.orders.mutations.editAddress(id, ctx.user.id, edit),
        );
        if (error) throw errorMap(error);
      }),
  },
  queries: {
    getPage: protectedProcedure
      .input(ordersGetPageInputSchema)
      .query(async ({ ctx, input }) => {
        const { data, error } = await tryCatch(
          ctx.app.public.orders.queries.getPage({
            userId: ctx.user.id,
            ...input,
          }),
        );

        if (error) {
          throw errorMap(error);
        }
        return data;
      }),

    findById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ ctx, input }) => {
        const { data: order, error } = await tryCatch(
          ctx.app.public.orders.queries.findById(input.id, ctx.user.id),
        );

        if (error) {
          throw errorMap(error);
        }

        return order;
      }),
  },
});
