import { brandsFindAllInputSchema } from "#lib/schemas/contracts/public/brands.ts";
import { tryCatch } from "#lib/utils/try-catch.ts";
import { createTRPCRouter, publicProcedure } from "#server/api/init.ts";
import { errorMap } from "../../error-map";

export const userBrandsRouter = createTRPCRouter({
  queries: {
    findAll: publicProcedure
      .input(brandsFindAllInputSchema)
      .query(async ({ ctx, input }) => {
        const { data, error } = await tryCatch(
          ctx.app.public.brands.queries.findAll(input),
        );
        if (error) {
          throw errorMap(error);
        }

        return data;
      }),
  },
});
