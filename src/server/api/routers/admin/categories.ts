import z from "zod";
import {
  categoryEntitySchema,
  updateCategoryInputSchema,
} from "#lib/schemas/entities/category.ts";
import { createTRPCRouter, adminProcedure } from "#server/api/init.ts";
import { errorMap } from "../../error-map";
import { tryCatch } from "#lib/utils/try-catch.ts";
import { deleteCategoryInputSchema } from "#lib/schemas/contracts/admin/categories.ts";

export const categoriesRouter = createTRPCRouter({
  /**
   * Queries
   */
  queries: {
    findRoots: adminProcedure.query(async ({ ctx }) => {
      const { data, error } = await tryCatch(
        ctx.app.admin.categories.queries.findRoots(),
      );
      if (error) {
        throw errorMap(error);
      }

      return data;
    }),
    findAll: adminProcedure.query(async ({ ctx }) => {
      const { data, error } = await tryCatch(
        ctx.app.admin.categories.queries.findAll(),
      );
      if (error) {
        throw errorMap(error);
      }

      return data;
    }),
  },

  /**
   * Mutations
   */
  mutations: {
    create: adminProcedure
      .input(
        categoryEntitySchema.omit({
          id: true,
          slug: true,
          created_at: true,
          updated_at: true,
        }),
      )
      .mutation(async ({ ctx, input }) => {
        const { data, error } = await tryCatch(
          ctx.app.admin.categories.mutations.create(input),
        );
        if (error) {
          throw errorMap(error);
        }
        return data;
      }),

    update: adminProcedure
      .input(updateCategoryInputSchema)
      .mutation(async ({ ctx, input }) => {
        const { data, error } = await tryCatch(
          ctx.app.admin.categories.mutations.update(input),
        );
        if (error) {
          throw errorMap(error);
        }
        return data;
      }),

    markArabicReviewed: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const { data, error } = await tryCatch(
          ctx.app.admin.categories.mutations.markArabicReviewed(input.id),
        );
        if (error) {
          throw errorMap(error);
        }
        return data;
      }),

    delete: adminProcedure
      .input(deleteCategoryInputSchema)
      .mutation(async ({ ctx, input }) => {
        const { data, error } = await tryCatch(
          ctx.app.admin.categories.mutations.delete(input),
        );
        if (error) {
          throw errorMap(error);
        }
        return data;
      }),
  },
});
