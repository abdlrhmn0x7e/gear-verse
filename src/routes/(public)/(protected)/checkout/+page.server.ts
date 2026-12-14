import { error } from "@sveltejs/kit";
import { app } from "#server/application/index.ts";
import { getSession } from "#server/auth.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async () => {
  const session = await getSession();
  if (!session) error(404);
  // Better Auth keeps ids as strings; the tables number them, as the tRPC context reads them
  const userId = parseInt(session.user.id);

  const [cart, addresses] = await Promise.all([
    app.public.carts.queries.find(userId),
    app.public.checkout.queries.getAddresses({ userId }),
  ]);

  return {
    cart,
    addresses,
    email: session.user.isAnonymous ? "" : session.user.email,
  };
};
