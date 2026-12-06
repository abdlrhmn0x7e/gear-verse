import z from "zod";
import { adminProcedure, createTRPCRouter } from "../../init";
import { tryCatch } from "#lib/utils/try-catch.ts";
import { errorMap } from "../../error-map";
import { createAttributeValueInputSchema } from "#lib/schemas/entities/attribute-value.ts";

export const attributeValuesRouter = createTRPCRouter({
  queries: {
    findAll: adminProcedure
      .input(z.object({ attributeId: z.number() }))
      .query(async ({ ctx, input }) => {
        const { data, error } = await tryCatch(
          ctx.app.admin.attributeValues.queries.findAll(input.attributeId),
        );

        if (error) {
          throw errorMap(error);
        }

        return data;
      }),
  },

  mutations: {
    create: adminProcedure
      .input(createAttributeValueInputSchema)
      .mutation(async ({ ctx, input }) => {
        const { data, error } = await tryCatch(
          ctx.app.admin.attributeValues.mutations.create(input),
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
          ctx.app.admin.attributeValues.mutations.delete(input.id),
        );

        if (error) {
          throw errorMap(error);
        }

        return data;
      }),
  },
});
