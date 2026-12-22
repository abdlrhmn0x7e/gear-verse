import z from "zod";
import { REVIEW_LIMITS } from "#lib/reviews/review.ts";
import { addressEntitySchema } from "./address";

const ratingSchema = z.number().int().min(1).max(5);
const writtenShape = {
  comment: z.string().trim().min(1).max(REVIEW_LIMITS.comment),
  name: z.string().trim().min(1).max(REVIEW_LIMITS.name),
  governorate: addressEntitySchema.shape.governorate,
};

/** The public form's fields, as a multipart form posts them. The photos are checked by their bytes on the server. */
export const submitReviewInputSchema = z.object({
  rating: z.coerce.number().pipe(ratingSchema),
  ...writtenShape,
  consent: z.literal("on"),
});
export type SubmitReviewInput = Omit<
  z.infer<typeof submitReviewInputSchema>,
  "consent"
>;

const reviewDetailsShape = {
  orderType: z.enum(["IN_STOCK", "BACKORDER"]),
  /** Calendar days, "2026-12-22"; null when nobody knows. */
  confirmedOn: z.iso.date("Enter a date").nullable(),
  deliveredOn: z.iso.date("Enter a date").nullable(),
};
export type ReviewDetails = z.infer<z.ZodObject<typeof reviewDetailsShape>>;

const datesInOrder = (details: ReviewDetails) =>
  !details.confirmedOn ||
  !details.deliveredOn ||
  details.deliveredOn >= details.confirmedOn;
const datesError = {
  error: "The delivery can't be before the confirmation",
  path: ["deliveredOn"],
};

/** What a new link or review is about. */
const subjectShape = {
  /** null for everything the order's customer has received, in one review */
  productId: z.number().int().positive().nullable(),
  /** null for an order taken over chat that isn't in the system */
  orderId: z.number().int().positive().nullable(),
};
const hasSubject = (subject: {
  productId: number | null;
  orderId: number | null;
}) => subject.productId !== null || subject.orderId !== null;
const subjectError = { error: "Choose a product", path: ["productId"] };

export const createReviewLinkInputSchema = z
  .object({ ...subjectShape, ...reviewDetailsShape })
  .refine(hasSubject, subjectError)
  .refine(datesInOrder, datesError);
export type CreateReviewLinkInput = z.infer<typeof createReviewLinkInputSchema>;

/** Everything a review says, as an admin types it in. */
const typedShape = {
  ...reviewDetailsShape,
  rating: ratingSchema,
  ...writtenShape,
  /** already uploaded through `/admin/media/upload` */
  photos: z.array(z.url()).max(REVIEW_LIMITS.photos),
  sentOn: z.iso.date("Enter a date"),
};

/** A review the customer sent some other way, such as on WhatsApp, typed in by an admin. */
export const addReviewInputSchema = z
  .object({
    /** the unused link it answers, whose products and order it keeps; null when there's none */
    linkId: z.number().int().positive().nullable(),
    ...subjectShape,
    ...typedShape,
    consent: z.literal(true),
  })
  .refine(
    (review) => review.linkId !== null || hasSubject(review),
    subjectError,
  )
  .refine(datesInOrder, datesError);
export type AddReviewInput = Omit<
  z.infer<typeof addReviewInputSchema>,
  "consent"
>;

export const editReviewInputSchema = z
  .object({
    id: z.number().int().positive(),
    ...typedShape,
    /** left out while the day is the same, so the review keeps its time and its place in the list */
    sentOn: typedShape.sentOn.optional(),
  })
  .refine(datesInOrder, datesError);
export type EditReviewInput = z.infer<typeof editReviewInputSchema>;

export const editReviewDetailsInputSchema = z
  .object({ id: z.number().int().positive(), ...reviewDetailsShape })
  .refine(datesInOrder, datesError);
export type EditReviewDetailsInput = z.infer<
  typeof editReviewDetailsInputSchema
>;

const reviewId = { id: z.number().int().positive() };
export const moderateReviewInputSchema = z.discriminatedUnion("action", [
  z.object({ ...reviewId, action: z.literal("approve") }),
  z.object({
    ...reviewId,
    action: z.literal("reject"),
    /** null for any other reason */
    reason: z.enum(["SPAM", "ABUSE"]).nullable(),
  }),
  z.object({
    ...reviewId,
    action: z.literal("feature"),
    featured: z.boolean(),
  }),
  z.object({
    ...reviewId,
    action: z.literal("reply"),
    /** empty takes the reply down */
    reply: z.string().trim().max(1000, "Keep it under 1,000 characters"),
  }),
]);
export type ModerateReviewInput = z.infer<typeof moderateReviewInputSchema>;
