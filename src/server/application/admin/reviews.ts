import { AppError } from "#lib/errors/app-error.ts";
import { REVIEW_LINK_DAYS } from "#lib/reviews/review.ts";
import type {
  CreateReviewLinkInput,
  EditReviewDetailsInput,
  ModerateReviewInput,
} from "#lib/schemas/entities/reviews.ts";
import { invalidateCache } from "#server/actions/cache.ts";
import { data } from "#server/data-access/index.ts";

/** 256 random bits: nobody guesses one, and the link says nothing about the order. */
function newToken() {
  return Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString(
    "base64url",
  );
}

const { queries, mutations } = data.admin.reviews;

export const _reviews = {
  queries: {
    findAll: () => queries.findAll(),
    findOrderItems: (orderId: number) => queries.findOrderItems(orderId),
  },

  mutations: {
    createLink: async (input: CreateReviewLinkInput) => {
      if (input.orderId !== null) {
        const items = await queries.findOrderItems(input.orderId);
        if (!items.some((item) => item.productId === input.productId)) {
          throw new AppError(
            "The customer hasn't received that product on this order",
            "BAD_REQUEST",
          );
        }
      }
      const link = await mutations.saveLink({
        ...input,
        token: newToken(),
        expiresAt: new Date(Date.now() + REVIEW_LINK_DAYS * 86_400_000),
      });
      if (!link) {
        throw new AppError("This item already has its review", "CONFLICT");
      }
      return link;
    },

    editDetails: async ({ id, ...details }: EditReviewDetailsInput) => {
      const review = await mutations.update(id, details);
      if (!review) throw new AppError("Review not found", "NOT_FOUND");
      await invalidateCache("reviews");
      return review;
    },

    moderate: async (input: ModerateReviewInput) => {
      const review = await moderate(input);
      if (!review) {
        throw new AppError(
          "This review has changed. Reload the page and try again.",
          "CONFLICT",
        );
      }
      await invalidateCache("reviews");
      return review;
    },
  },
};

/** Each decision, and the statuses it can be made from. */
function moderate(input: ModerateReviewInput) {
  switch (input.action) {
    case "approve":
      return mutations.update(
        input.id,
        { status: "APPROVED", rejection: null },
        ["PENDING", "REJECTED"],
      );
    case "reject":
      return mutations.update(
        input.id,
        { status: "REJECTED", rejection: input.reason, featured: false },
        ["PENDING", "APPROVED"],
      );
    case "feature":
      return mutations.update(input.id, { featured: input.featured }, [
        "APPROVED",
      ]);
    case "reply":
      return mutations.update(input.id, { reply: input.reply || null }, [
        "PENDING",
        "APPROVED",
        "REJECTED",
      ]);
  }
}
