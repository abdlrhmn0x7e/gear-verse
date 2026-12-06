import { data } from "#server/data-access/index.ts";
import {
  type CreateReviewInput,
  type UpdateReviewInput,
} from "#lib/schemas/entities/reviews.ts";
import { tryCatch } from "#lib/utils/try-catch.ts";
import { AppError } from "#lib/errors/app-error.ts";
import { invalidateCache } from "#server/actions/cache.ts";

export const _reviews = {
  queries: {
    findAll: async (productId: number) => {
      return data.public.reviews.queries.findAll(productId);
    },

    findFeatured: async (limit: number) => {
      return data.public.reviews.queries.findFeatured(limit);
    },
  },

  mutations: {
    create: async (
      review: CreateReviewInput,
      userId: number,
      productId: number,
    ) => {
      const { data: createdReview, error } = await tryCatch(
        data.public.reviews.mutations.create({
          ...review,
          userId,
          productId,
        }),
      );

      if (error) {
        throw new AppError("Failed to create review", "CONFLICT", {
          cause: error,
        });
      }

      await invalidateCache("reviews");
      return createdReview;
    },

    update: async (id: number, userId: number, review: UpdateReviewInput) => {
      const { data: updatedReview, error } = await tryCatch(
        data.public.reviews.mutations.update(id, userId, review),
      );

      if (error) {
        throw new AppError("Failed to update review", "INTERNAL", {
          cause: error,
        });
      }

      if (!updatedReview) {
        throw new AppError("Failed to update review", "NOT_FOUND", {
          cause: error,
        });
      }

      await invalidateCache("reviews");
      return updatedReview;
    },

    delete: async (id: number, userId: number) => {
      const { data: updatedReview, error } = await tryCatch(
        data.public.reviews.mutations.delete(id, userId),
      );

      if (error) {
        throw new AppError("Failed to update review", "INTERNAL", {
          cause: error,
        });
      }

      if (!updatedReview) {
        throw new AppError("Failed to update review", "NOT_FOUND", {
          cause: error,
        });
      }

      await invalidateCache("reviews");
      return updatedReview;
    },
  },
};
