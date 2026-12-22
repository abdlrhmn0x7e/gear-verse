import { getRequestEvent } from "$app/server";
import { localizeHref } from "#lib/i18n/navigation.ts";
import { surveyCookieName } from "#server/application/helpers/customer-reviews.ts";
import { createTRPCRouter, protectedProcedure } from "#server/api/init.ts";
import { TRPCError } from "@trpc/server";
import { createAddressInputSchema } from "#lib/schemas/entities/address.ts";
import { tryCatch } from "#lib/utils/try-catch.ts";
import { errorMap } from "../../error-map";
import {
  completeCheckoutInputSchema,
  deleteAddressInputSchema,
} from "#lib/schemas/contracts/public/checkout.ts";

export const userCheckoutRouter = createTRPCRouter({
  queries: {
    getAddresses: protectedProcedure.query(async ({ ctx }) => {
      const { data: addresses, error } = await tryCatch(
        ctx.app.public.checkout.queries.getAddresses({
          userId: ctx.user.id,
        }),
      );
      if (error) {
        throw errorMap(error);
      }

      return addresses;
    }),
  },

  mutations: {
    addAddress: protectedProcedure
      .input(createAddressInputSchema)
      .mutation(async ({ ctx, input }) => {
        const { data, error } = await tryCatch(
          ctx.app.public.checkout.mutations.addAddress(input, ctx.user.id),
        );
        if (error) {
          throw errorMap(error);
        }

        return data;
      }),

    deleteAddress: protectedProcedure
      .input(deleteAddressInputSchema)
      .mutation(async ({ ctx, input }) => {
        const { data, error } = await tryCatch(
          ctx.app.public.checkout.mutations.deleteAddress({
            id: input.id,
            userId: ctx.user.id,
          }),
        );
        if (error) {
          throw errorMap(error);
        }

        return data;
      }),

    complete: protectedProcedure
      .input(completeCheckoutInputSchema)
      .mutation(async ({ ctx, input }) => {
        // a saved address must be one of the customer's own
        if ("addressId" in input) {
          const { data: isOwnedAddress, error: findAddressError } =
            await tryCatch(
              ctx.app.public.checkout.queries.isOwnedAddress({
                addressId: input.addressId,
                userId: ctx.user.id,
              }),
            );
          if (findAddressError) {
            throw errorMap(findAddressError);
          }

          if (!isOwnedAddress) {
            throw new TRPCError({
              code: "BAD_REQUEST",
              message: "Please choose one of your saved addresses",
            });
          }
        }

        // validate cart
        const { data: cart, error: findCartError } = await tryCatch(
          ctx.app.public.carts.queries.find(ctx.user.id),
        );

        if (findCartError) {
          throw errorMap(findCartError);
        }

        if (!cart) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Cart not found",
          });
        }

        if (cart.items.length === 0) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Cart is empty",
          });
        }

        const unavailable = cart.items.find((item) => !item.available);
        if (unavailable) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: `${unavailable.title} is no longer available, please remove it from your cart`,
          });
        }

        const { data: itemsStock, error: getItemsStockError } = await tryCatch(
          ctx.app.public.carts.queries.getItemsStock(
            cart.items.map((item) => ({
              productId: item.productId,
              productVariantId: item.productVariantId,
            })),
          ),
        );
        if (getItemsStockError) {
          throw errorMap(getItemsStockError);
        }

        const cartItemsMap = new Map(
          cart.items.map((item) => [
            `${item.productId}-${item.productVariantId}`,
            item,
          ]),
        );
        // only lines short now may backorder, the disclaimer named exactly those;
        // a line that runs short mid-checkout fails on the stock check instead
        const backorderKeys = new Set<string>();
        for (const item of itemsStock) {
          const key = `${item.productId}-${item.productVariantId}`;
          const cartItem = cartItemsMap.get(key);
          if (cartItem?.comingSoon) continue;
          if (cartItem?.allowBackorder && cartItem.quantity > item.stock) {
            backorderKeys.add(key);
            continue;
          }
          if (cartItem && cartItem.quantity > item.stock) {
            throw new TRPCError({
              code: "BAD_REQUEST",
              message:
                item.stock > 0
                  ? `Insufficient stock for ${cartItem.title}: only ${item.stock} left`
                  : `Insufficient stock for ${cartItem.title}: it is out of stock`,
            });
          }
        }

        // create an order, order items and clear the cart
        const { data: order, error: createOrderError } = await tryCatch(
          ctx.app.public.checkout.mutations.create({
            cartId: cart.id,
            input: {
              userId: ctx.user.id,
              paymentMethod: input.paymentMethod,
              address: "addressId" in input ? input.addressId : input.address,
              status: "PENDING",
            },
            items: cart.items.map((item) => ({
              productId: item.productId,
              productVariantId: item.productVariantId,
              quantity: item.quantity,
              comingSoon: item.comingSoon,
              allowBackorder: backorderKeys.has(
                `${item.productId}-${item.productVariantId}`,
              ),
            })),
          }),
        );

        if (createOrderError) {
          throw errorMap(createOrderError);
        }

        // Only the confirmation request needs the email. Keep it out of order history and the URL.
        const { cookies, url } = getRequestEvent();
        if (url.protocol === "https:") {
          cookies.set(surveyCookieName(order.id), input.email, {
            path: localizeHref("/checkout/success", { locale: input.locale }),
            httpOnly: true,
            secure: true,
            sameSite: "strict",
            maxAge: 120,
          });
        }

        return order;
      }),
  },
});
