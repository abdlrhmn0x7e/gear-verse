import { AppError } from "#lib/errors/app-error.ts";
import { REVIEW_LINK_DAYS } from "#lib/reviews/review.ts";
import { s3IsPublicUrl } from "#lib/s3.ts";
import type {
  AddReviewInput,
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

/** Makes a link, or a review that needs none, for a chat order or for something the order's customer has received. */
async function create(
  review: Omit<Parameters<typeof mutations.create>[0], "token" | "expiresAt">,
) {
  if (review.orderId) {
    const items = await queries.findOrderItems(review.orderId);
    if (!items.some((item) => item.productId === review.productId)) {
      throw new AppError(
        "The customer hasn't received that product on this order",
        "BAD_REQUEST",
      );
    }
  }
  const saved = await mutations.create({
    ...review,
    token: newToken(),
    expiresAt: new Date(Date.now() + REVIEW_LINK_DAYS * 86_400_000),
  });
  if (!saved) {
    throw new AppError("This item already has its review", "CONFLICT");
  }
  return saved;
}

export const _reviews = {
  queries: {
    findAll: () => queries.findAll(),
    findOrderItems: (orderId: number) => queries.findOrderItems(orderId),
  },

  mutations: {
    createLink: (input: CreateReviewLinkInput) => create(input),

    /** Shows at once: the admin typing it in has read it. It spends the link it answers, so nobody reviews twice. */
    add: async ({
      linkId,
      productId,
      orderId,
      sentOn,
      ...review
    }: AddReviewInput) => {
      if (!review.photos.every(s3IsPublicUrl)) {
        throw new AppError("Photos must be uploaded files", "BAD_REQUEST");
      }
      // midday in Egypt, so the store prints the day that was picked, but never later than now
      const sentAt = Date.parse(`${sentOn}T10:00:00Z`);
      const written = {
        ...review,
        status: "APPROVED" as const,
        submittedAt: new Date(Math.min(sentAt, Date.now())),
      };
      const saved =
        linkId === null
          ? await create({ ...written, productId, orderId })
          : await mutations.update(linkId, written, ["INVITED"]);
      if (!saved) {
        throw new AppError("This link already has its review", "CONFLICT");
      }
      await invalidateCache("reviews");
      return saved;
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
