import {
  createMutation,
  createQuery,
  useQueryClient,
} from "@tanstack/svelte-query";
import { TRPCClientError } from "@trpc/client";
import { trpc, type RouterInput, type RouterOutput } from "#lib/trpc.ts";

export type Cart = RouterOutput["public"]["carts"]["queries"]["find"];
type CartItem = RouterInput["public"]["carts"]["mutations"]["addItem"];

/** Query key of the visitor's cart; every cart query lives under ["public", "carts"]. */
export const CART_QUERY_KEY = ["public", "carts", "find"] as const;

/**
 * The visitor's cart, loaded in the browser after hydration so the page's HTML stays the same for everyone. A
 * visitor without a session gets a 401 and no cart, which reads as an empty one.
 */
export function createCartQuery() {
  return createQuery(() => ({
    queryKey: CART_QUERY_KEY,
    queryFn: () => trpc.public.carts.queries.find.query(),
    retry: false,
  }));
}

/** Cart lines store a null variant for products without variants, so the lookup normalizes undefined to null. */
export function findCartLine(
  cart: Cart | undefined,
  productId: number,
  variantId: number | null | undefined,
) {
  return cart?.items.find(
    (item) =>
      item.productId === productId &&
      item.productVariantId === (variantId ?? null),
  );
}

function hasCode(error: unknown, code: "UNAUTHORIZED" | "NOT_FOUND") {
  return error instanceof TRPCClientError && error.data?.code === code;
}

/**
 * Runs a write that needs a session, signing the visitor in anonymously first when they have none. The navbar usually
 * makes that session on the first visit; this covers a click that comes before it. Better Auth's client loads only
 * then, so pages don't ship it for the rare case.
 */
export async function withSession<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    if (!hasCode(error, "UNAUTHORIZED")) throw error;
    const { authClient } = await import("#lib/auth-client.ts");
    const { error: signInError } = await authClient.signIn.anonymous();
    if (signInError) throw error;
    return run();
  }
}

/** Adds one unit of an item; the cart query refetches after. */
export function createAddToCart(
  options: { onSuccess?: () => void; onError?: (error: Error) => void } = {},
) {
  const queryClient = useQueryClient();
  return createMutation(() => ({
    mutationFn: (item: CartItem) =>
      withSession(async () => {
        try {
          return await trpc.public.carts.mutations.addItem.mutate(item);
        } catch (error) {
          // a new session has no cart until carts.find makes one
          if (!hasCode(error, "NOT_FOUND")) throw error;
          await trpc.public.carts.queries.find.query();
          return trpc.public.carts.mutations.addItem.mutate(item);
        }
      }),
    onSuccess: async () => {
      // the navbar badge and cart drawer read this query, so they'd otherwise show the cart from before
      await queryClient.invalidateQueries({ queryKey: ["public", "carts"] });
      options.onSuccess?.();
    },
    onError: options.onError,
  }));
}

/** Removes one unit of an item. */
export function createRemoveFromCart(
  options: { onError?: (error: Error) => void } = {},
) {
  const queryClient = useQueryClient();
  return createMutation(() => ({
    mutationFn: (item: CartItem) =>
      trpc.public.carts.mutations.removeItem.mutate({
        productId: item.productId,
        productVariantId: item.productVariantId ?? null,
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["public", "carts"] }),
    onError: options.onError,
  }));
}
