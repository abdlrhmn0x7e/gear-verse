import {
  createProductInputSchema,
  updateProductInputSchema,
} from "#lib/schemas/entities/index.ts";
import z from "zod";
import {
  productsBulkDeleteInputSchema,
  productsGetPageInputSchema,
  productsGetByCategoryInputSchema,
  productsGetPinnedInputSchema,
  productsReorderCategoryInputSchema,
  productsReorderPinnedInputSchema,
  productsReorderStoreInputSchema,
} from "#lib/schemas/contracts/admin/products.ts";
import { tryCatch } from "#lib/utils/try-catch.ts";
import { errorMap } from "../../error-map";
import { createTRPCRouter, adminProcedure } from "#server/api/init.ts";

export const productsRouter = createTRPCRouter({
  /**
   * Queries
   */
  queries: {
    getPage: adminProcedure
      .input(productsGetPageInputSchema)
      .query(async ({ ctx, input }) => {
        const { data, error } = await tryCatch(
          ctx.app.admin.products.queries.getPage(input),
        );

        if (error) {
          throw errorMap(error);
        }

        return data;
      }),

    getPinned: adminProcedure
      .input(productsGetPinnedInputSchema)
      .query(async ({ ctx, input }) => {
        const { data, error } = await tryCatch(
          ctx.app.admin.products.queries.getPinned(input.filters),
        );

        if (error) {
          throw errorMap(error);
        }

        return data;
      }),

    getByCategory: adminProcedure
      .input(productsGetByCategoryInputSchema)
      .query(async ({ ctx, input }) => {
        const { data, error } = await tryCatch(
          ctx.app.admin.products.queries.getByCategory(input.categoryId),
        );

        if (error) {
          throw errorMap(error);
        }

        return data;
      }),

    findById: adminProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ ctx, input }) => {
        const { data: product, error: productError } = await tryCatch(
          ctx.app.admin.products.queries.findById(input.id),
        );
        if (productError) {
          throw errorMap(productError);
        }

        return product;
      }),

    getSalesStats: adminProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ ctx, input }) => {
        const { data, error } = await tryCatch(
          ctx.app.admin.products.queries.getSalesStats(input.id),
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
    createDeep: adminProcedure
      .input(createProductInputSchema)
      .mutation(async ({ ctx, input }) => {
        const { data, error } = await tryCatch(
          ctx.app.admin.products.mutations.createDeep(input),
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
          ctx.app.admin.products.mutations.markArabicReviewed(input.id),
        );
        if (error) {
          throw errorMap(error);
        }
        return data;
      }),

    editDeep: adminProcedure
      .input(z.object({ id: z.number(), data: updateProductInputSchema }))
      .mutation(async ({ ctx, input }) => {
        const { data, error } = await tryCatch(
          ctx.app.admin.products.mutations.editDeep(input.id, input.data),
        );
        if (error) {
          throw errorMap(error);
        }

        return data;
      }),

    pin: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const { data, error } = await tryCatch(
          ctx.app.admin.products.mutations.pin(input.id),
        );
        if (error) {
          throw errorMap(error);
        }

        return data;
      }),

    unpin: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const { data, error } = await tryCatch(
          ctx.app.admin.products.mutations.unpin(input.id),
        );
        if (error) {
          throw errorMap(error);
        }

        return data;
      }),

    reorderPinned: adminProcedure
      .input(productsReorderPinnedInputSchema)
      .mutation(async ({ ctx, input }) => {
        const { data, error } = await tryCatch(
          ctx.app.admin.products.mutations.reorderPinned(input.ids),
        );
        if (error) {
          throw errorMap(error);
        }

        return data;
      }),

    reorderStore: adminProcedure
      .input(productsReorderStoreInputSchema)
      .mutation(async ({ ctx, input }) => {
        const { data, error } = await tryCatch(
          ctx.app.admin.products.mutations.reorderStore(input.ids),
        );
        if (error) {
          throw errorMap(error);
        }

        return data;
      }),

    reorderCategory: adminProcedure
      .input(productsReorderCategoryInputSchema)
      .mutation(async ({ ctx, input }) => {
        const { data, error } = await tryCatch(
          ctx.app.admin.products.mutations.reorderCategory(
            input.categoryId,
            input.ids,
          ),
        );
        if (error) {
          throw errorMap(error);
        }

        return data;
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const { data, error } = await tryCatch(
          ctx.app.admin.products.mutations.delete(input.id),
        );
        if (error) {
          throw errorMap(error);
        }

        return data;
      }),

    bulkDelete: adminProcedure
      .input(productsBulkDeleteInputSchema)
      .mutation(async ({ ctx, input }) => {
        const { data, error } = await tryCatch(
          ctx.app.admin.products.mutations.deleteMany(input.ids),
        );
        if (error) {
          throw errorMap(error);
        }

        return data;
      }),
  },
});
