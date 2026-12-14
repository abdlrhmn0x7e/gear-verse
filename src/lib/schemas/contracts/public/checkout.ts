import z from "zod";
import { orderEntitySchema } from "#lib/schemas/entities/order.ts";
import { routing } from "#lib/i18n/routing.ts";
import { createAddressInputSchema } from "../../entities/address";

export const checkoutEmailSchema = z.string().trim().max(254).pipe(z.email());

const checkoutDetails = z.object({
  paymentMethod: orderEntitySchema.shape.paymentMethod,
  email: checkoutEmailSchema,
  locale: z.enum(routing.locales),
});

export const checkoutInputSchema = checkoutDetails.extend({
  addressId: z.coerce
    .number<number>("Address ID must be a number")
    .positive("Please select a valid address"),
});
export type CheckoutInput = z.infer<typeof checkoutInputSchema>;

/** A first-time customer places the order with the address they just typed, saved alongside it. */
export const checkoutWithNewAddressInputSchema = checkoutDetails.extend({
  address: createAddressInputSchema,
});

export const completeCheckoutInputSchema = z.union([
  checkoutInputSchema,
  checkoutWithNewAddressInputSchema,
]);
export type CompleteCheckoutInput = z.infer<typeof completeCheckoutInputSchema>;

export const deleteAddressInputSchema = z.object({
  id: z.number().positive(),
});
