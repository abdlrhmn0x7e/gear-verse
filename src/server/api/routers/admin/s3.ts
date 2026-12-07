import { s3GetPresignedUrl } from "#lib/s3.ts";
import { createTRPCRouter, adminProcedure } from "#server/api/init.ts";
import { tryCatch } from "#lib/utils/try-catch.ts";
import { TRPCError } from "@trpc/server";
import z from "zod";
import { s3GetPresignedUrlInputSchema } from "#lib/schemas/contracts/admin/s3.ts";

export const s3Router = createTRPCRouter({
  /**
   * Mutations
   */
  getPresignedUrl: adminProcedure
    .input(s3GetPresignedUrlInputSchema)
    .mutation(async ({ input }) => {
      const { data, error } = await tryCatch(s3GetPresignedUrl(input));

      if (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: error.message,
        });
      }

      return data;
    }),

  getPresignedUrls: adminProcedure
    .input(z.array(s3GetPresignedUrlInputSchema))
    .mutation(async ({ input }) => {
      const { data: presignedUrls, error: presignedUrlsError } = await tryCatch(
        Promise.all(input.map((item) => s3GetPresignedUrl(item))),
      );

      if (presignedUrlsError) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: presignedUrlsError.message,
        });
      }

      return presignedUrls;
    }),
});
