import { AppError } from "#lib/errors/app-error.ts";
import { REVIEW_LINK_DAYS } from "#lib/reviews/review.ts";
import { s3IsPublicUrl } from "#lib/s3.ts";
import type {
  AddReviewInput,
  CreateReviewLinkInput,
  EditReviewDetailsInput,
  EditReviewInput,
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

/** An order's received products with their own links, and its link for all of them together. */
async function findOrderLinks(orderId: number) {
  const [items, joint] = await Promise.all([
    queries.findOrderItems(orderId),
    queries.findJointLink(orderId),
  ]);
  return { items, joint };
}

/** What a new link or review is about, once the order allows it. */
async function findSubject({
  productId,
  orderId,
}: Pick<CreateReviewLinkInput, "productId" | "orderId">) {
  if (orderId === null) return { productId };

  const { items, joint } = await findOrderLinks(orderId);
  const written = (link: { status: string } | null) =>
    !!link && link.status !== "INVITED";
  if (productId === null) {
    if (items.length < 2) {
      throw new AppError(
        "The customer hasn't received several products on this order",
        "BAD_REQUEST",
      );
    }
    if (items.some((item) => written(item.link))) {
      throw new AppError(
        "The customer already reviewed an item of this order on its own",
        "CONFLICT",
      );
    }
    return { productIds: items.map((item) => item.productId) };
  }
  if (!items.some((item) => item.productId === productId)) {
    throw new AppError(
      "The customer hasn't received that product on this order",
      "BAD_REQUEST",
    );
  }
  if (written(joint)) {
    throw new AppError(
      "The customer already reviewed this whole order",
      "CONFLICT",
    );
  }
  return { productId };
}

/** Makes a link, or a review that needs none, for a chat order or for what the order's customer has received. */
async function create({
  productId,
  orderId,
  ...review
}: Pick<CreateReviewLinkInput, "productId" | "orderId"> &
  Omit<
    Parameters<typeof mutations.create>[0],
    "token" | "expiresAt" | "productIds"
  >) {
  const saved = await mutations.create({
    ...review,
    ...(await findSubject({ productId, orderId })),
    orderId,
    token: newToken(),
    expiresAt: new Date(Date.now() + REVIEW_LINK_DAYS * 86_400_000),
  });
  if (!saved) {
    throw new AppError("This already has its review", "CONFLICT");
  }
  return saved;
}

/** Midday in Egypt, so the store prints the day that was picked, but never later than now. */
const middayOn = (day: string) =>
  new Date(Math.min(Date.parse(`${day}T10:00:00Z`), Date.now()));

function checkPhotos(photos: string[]) {
  if (!photos.every(s3IsPublicUrl)) {
    throw new AppError("Photos must be uploaded files", "BAD_REQUEST");
  }
}

export const _reviews = {
  queries: {
    findAll: () => queries.findAll(),
    findOrderLinks,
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
      checkPhotos(review.photos);
      const written = {
        ...review,
        status: "APPROVED" as const,
        submittedAt: middayOn(sentOn),
      };
      const saved =
        linkId === null
          ? await create({ ...written, productId, orderId })
          : await mutations.update(linkId, written, ["INVITED"]);
      if (!saved) {
        throw new AppError("This link already has its review", "CONFLICT");
      }
      await mutations.closeOtherLinks(saved.id);
      await invalidateCache("reviews");
      return saved;
    },

    /** Changes anything a review says, whoever wrote it. What the customer sent is kept for admins to see. */
    edit: async ({ id, sentOn, ...changes }: EditReviewInput) => {
      checkPhotos(changes.photos);
      const review = await mutations.edit(id, {
        ...changes,
        ...(sentOn && { submittedAt: middayOn(sentOn) }),
      });
      if (!review) throw new AppError("Review not found", "NOT_FOUND");
      await invalidateCache("reviews");
      return review;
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
