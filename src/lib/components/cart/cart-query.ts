import { trpc } from "#lib/trpc.ts";

/** The visitor's cart, shared by the navbar's count and the drawer. Invalidate `["public", "carts"]` after a change. */
export const cartQuery = {
  queryKey: ["public", "carts", "find"],
  queryFn: () => trpc.public.carts.queries.find.query(),
};
