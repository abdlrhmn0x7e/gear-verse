import z from "zod";
import { REVIEW_LIMITS } from "#lib/reviews/review.ts";
import { addressEntitySchema } from "./address";

/** The public form's fields, as a multipart form posts them. The photos are checked by their bytes on the server. */
export const submitReviewInputSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(1).max(REVIEW_LIMITS.comment),
  name: z.string().trim().min(1).max(REVIEW_LIMITS.name),
  governorate: addressEntitySchema.shape.governorate,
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

export const createReviewLinkInputSchema = z
  .object({
    productId: z.number().int().positive(),
    /** null for an order taken over chat that isn't in the system */
    orderId: z.number().int().positive().nullable(),
    ...reviewDetailsShape,
  })
  .refine(datesInOrder, datesError);
export type CreateReviewLinkInput = z.infer<typeof createReviewLinkInputSchema>;

export const editReviewDetailsInputSchema = z
  .object({ id: z.number().int().positive(), ...reviewDetailsShape })
  .refine(datesInOrder, datesError);
export type EditReviewDetailsInput = z.infer<
  typeof editReviewDetailsInputSchema
>;

const reviewId = { id: z.number().int().positive() };
export const moderateReviewInputSchema = z.discriminatedUnion("action", [
  z.object({ ...reviewId, action: z.literal("approve") }),
  // a low rating is never a reason, so these two are all there is
  z.object({
    ...reviewId,
    action: z.literal("reject"),
    reason: z.enum(["SPAM", "ABUSE"]),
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
