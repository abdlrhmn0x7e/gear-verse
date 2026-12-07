import { error } from "@sveltejs/kit";
import { app } from "#server/application/index.ts";
import { getSession } from "#server/auth.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ url }) => {
  const session = await getSession();
  if (!session) error(404);
  // Better Auth keeps ids as strings; the tables number them, as the tRPC context reads them
  const userId = parseInt(session.user.id);

  const orderId = Number(url.searchParams.get("orderId") ?? undefined);
  if (Number.isNaN(orderId)) error(404);

  // throws for an order that is missing or someone else's, so the visitor gets the error page, as on production
  const order = await app.public.orders.queries.findById(
    orderId,
    userId,
  );

  return { order, isAnonymous: session.user.isAnonymous === true };
};
