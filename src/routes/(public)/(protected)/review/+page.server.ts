import { app } from "#server/application/index.ts";
import { getSession } from "#server/auth.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async () => {
  const session = await getSession();
  return {
    guest: !session || session.user.isAnonymous === true,
    products: session
      ? await app.public.orders.queries.latestReviewProducts(
          Number(session.user.id),
        )
      : [],
  };
};
