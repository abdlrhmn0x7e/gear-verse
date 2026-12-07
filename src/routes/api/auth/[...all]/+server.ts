import { toSvelteKitHandler } from "better-auth/svelte-kit";
import { auth } from "#server/auth.ts";

// a route rather than better-auth's handle hook, so only auth requests load the auth server
const handler = toSvelteKitHandler(auth);

export { handler as GET, handler as POST };
