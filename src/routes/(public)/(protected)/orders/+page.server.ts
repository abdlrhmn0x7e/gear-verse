import { error } from "@sveltejs/kit";
import { ORDERS_PAGE_SIZE } from "#lib/orders/status.ts";
import { app } from "#server/application/index.ts";
import { getSession } from "#server/auth.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async () => {
  const session = await getSession();
  if (!session) error(404);
  // Better Auth keeps ids as strings; the tables number them, as the tRPC context reads them
  const userId = parseInt(session.user.id);

  const firstPage = await app.public.orders.queries.getPage({
    userId,
    pageSize: ORDERS_PAGE_SIZE,
  });

  return { isGuest: session.user.isAnonymous === true, firstPage };
};
