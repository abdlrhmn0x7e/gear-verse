import { tryCatch } from "#lib/utils/try-catch.ts";
import { errorMap } from "../../error-map";
import { adminProcedure, createTRPCRouter } from "../../init";
import {
  connectCategoryAttributeInputSchema,
  createAttributeInputSchema,
  updateAttributeInputSchema,
} from "#lib/schemas/entities/attribute.ts";
import z from "zod";

export const attributesRouter = createTRPCRouter({
  queries: {
    getAll: adminProcedure.query(async ({ ctx }) => {
      const { data, error } = await tryCatch(
        ctx.app.admin.attributes.queries.getAll(),
      );

      if (error) {
        throw errorMap(error);
      }

      return data;
    }),

    getCategoryAttributes: adminProcedure
      .input(z.object({ categoryId: z.number() }))
      .query(async ({ ctx, input }) => {
        const { data, error } = await tryCatch(
          ctx.app.admin.attributes.queries.getCategoryAttributes(
            input.categoryId,
          ),
        );

        if (error) {
          throw errorMap(error);
        }

        return data;
      }),

    getAllConnections: adminProcedure.query(async ({ ctx }) => {
      const { data, error } = await tryCatch(
        ctx.app.admin.attributes.queries.getAllConnections(),
      );

      if (error) {
        throw errorMap(error);
      }

      return data;
    }),
  },

  mutations: {
    create: adminProcedure
      .input(createAttributeInputSchema)
      .mutation(async ({ ctx, input }) => {
        const { data: createdAttribute, error } = await tryCatch(
          ctx.app.admin.attributes.mutations.create(input),
        );
        if (error) {
          throw errorMap(error);
        }

        return createdAttribute;
      }),

    update: adminProcedure
      .input(updateAttributeInputSchema.extend({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const { id, ...data } = input;
        const { data: updatedAttribute, error } = await tryCatch(
          ctx.app.admin.attributes.mutations.update(id, data),
        );
        if (error) {
          throw errorMap(error);
        }

        return updatedAttribute;
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const { data: deletedAttribute, error } = await tryCatch(
          ctx.app.admin.attributes.mutations.delete(input.id),
        );
        if (error) {
          throw errorMap(error);
        }

        return deletedAttribute;
      }),

    connect: adminProcedure
      .input(connectCategoryAttributeInputSchema)
      .mutation(async ({ ctx, input }) => {
        const { data: result, error } = await tryCatch(
          ctx.app.admin.attributes.mutations.connect(input),
        );
        if (error) {
          throw errorMap(error);
        }
        return result;
      }),

    disconnect: adminProcedure
      .input(connectCategoryAttributeInputSchema)
      .mutation(async ({ ctx, input }) => {
        const { data: result, error } = await tryCatch(
          ctx.app.admin.attributes.mutations.disconnect(input),
        );
        if (error) {
          throw errorMap(error);
        }
        return result;
      }),
  },
});
