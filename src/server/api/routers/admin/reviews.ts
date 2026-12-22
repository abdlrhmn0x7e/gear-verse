import z from "zod";
import {
  addReviewInputSchema,
  createReviewLinkInputSchema,
  editReviewDetailsInputSchema,
  editReviewInputSchema,
  moderateReviewInputSchema,
} from "#lib/schemas/entities/reviews.ts";
import { tryCatch } from "#lib/utils/try-catch.ts";
import { adminProcedure, createTRPCRouter } from "#server/api/init.ts";
import { errorMap } from "../../error-map";

export const reviewsRouter = createTRPCRouter({
  queries: {
    findAll: adminProcedure.query(async ({ ctx }) => {
      const { data, error } = await tryCatch(
        ctx.app.admin.reviews.queries.findAll(),
      );
      if (error) {
        throw errorMap(error);
      }
      return data;
    }),

    findOrderLinks: adminProcedure
      .input(z.object({ orderId: z.number() }))
      .query(async ({ ctx, input }) => {
        const { data, error } = await tryCatch(
          ctx.app.admin.reviews.queries.findOrderLinks(input.orderId),
        );
        if (error) {
          throw errorMap(error);
        }
        return data;
      }),
  },

  mutations: {
    createLink: adminProcedure
      .input(createReviewLinkInputSchema)
      .mutation(async ({ ctx, input }) => {
        const { data, error } = await tryCatch(
          ctx.app.admin.reviews.mutations.createLink(input),
        );
        if (error) {
          throw errorMap(error);
        }
        return data;
      }),

    add: adminProcedure
      .input(addReviewInputSchema)
      .mutation(async ({ ctx, input }) => {
        const { data, error } = await tryCatch(
          ctx.app.admin.reviews.mutations.add(input),
        );
        if (error) {
          throw errorMap(error);
        }
        return data;
      }),

    edit: adminProcedure
      .input(editReviewInputSchema)
      .mutation(async ({ ctx, input }) => {
        const { data, error } = await tryCatch(
          ctx.app.admin.reviews.mutations.edit(input),
        );
        if (error) {
          throw errorMap(error);
        }
        return data;
      }),

    editDetails: adminProcedure
      .input(editReviewDetailsInputSchema)
      .mutation(async ({ ctx, input }) => {
        const { data, error } = await tryCatch(
          ctx.app.admin.reviews.mutations.editDetails(input),
        );
        if (error) {
          throw errorMap(error);
        }
        return data;
      }),

    moderate: adminProcedure
      .input(moderateReviewInputSchema)
      .mutation(async ({ ctx, input }) => {
        const { data, error } = await tryCatch(
          ctx.app.admin.reviews.mutations.moderate(input),
        );
        if (error) {
          throw errorMap(error);
        }
        return data;
      }),
  },
});
