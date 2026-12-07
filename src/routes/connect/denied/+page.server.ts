import { getSession } from "#server/auth.ts";
import type { PageServerLoad } from "./$types";

// where /connect/sign-in sends a visitor who isn't an active admin, or a client it doesn't trust (?reason=client)
export const load: PageServerLoad = async ({ url }) => {
  if (url.searchParams.get("reason") === "client") {
    return { reason: "client" as const, email: null };
  }

  const session = await getSession();
  return {
    reason: "admin" as const,
    email: session && !session.user.isAnonymous ? session.user.email : null,
  };
};
