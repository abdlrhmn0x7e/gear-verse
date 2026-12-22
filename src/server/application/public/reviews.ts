import { AppError } from "#lib/errors/app-error.ts";
import { REVIEW_LIMITS, reviewLinkState } from "#lib/reviews/review.ts";
import { s3PutObject } from "#lib/s3.ts";
import type { SubmitReviewInput } from "#lib/schemas/entities/reviews.ts";
import { data } from "#server/data-access/index.ts";
import { imageType } from "../helpers/download-image";

const { queries, mutations } = data.public.reviews;

/** The photo's bytes, once they are small enough and really are a JPEG, PNG or WebP, whatever the browser called them. */
async function readPhoto(file: File) {
  if (file.size > REVIEW_LIMITS.photoBytes) {
    throw new AppError("A photo is over 10 MB", "BAD_REQUEST");
  }
  const body = Buffer.from(await file.arrayBuffer());
  const mimeType = imageType(body);
  if (!mimeType) {
    throw new AppError("A photo isn't a JPEG, PNG or WebP", "BAD_REQUEST");
  }
  return { key: `review-${crypto.randomUUID()}`, body, mimeType };
}

export const _reviews = {
  queries: {
    findAll: (productId: number) => queries.findAll(productId),
    findFeatured: (limit: number) => queries.findFeatured(limit),
    summarize: () => queries.summarize(),
    getPage: (input: { page: number; pageSize: number }) =>
      queries.getPage(input),

    findLink: async (token: string) => {
      const link = await queries.findLink(token);
      if (!link) throw new AppError("Review link not found", "NOT_FOUND");
      return { products: link.products, state: reviewLinkState(link) };
    },
  },

  mutations: {
    /** Saves the review for an admin to approve. False when the link can't be used any more. */
    submit: async (token: string, review: SubmitReviewInput, files: File[]) => {
      if (files.length > REVIEW_LIMITS.photos) {
        throw new AppError("Too many photos", "BAD_REQUEST");
      }
      const photos = await Promise.all(files.map(readPhoto));
      return mutations.submit(token, review, () =>
        Promise.all(photos.map(s3PutObject)),
      );
    },
  },
};
