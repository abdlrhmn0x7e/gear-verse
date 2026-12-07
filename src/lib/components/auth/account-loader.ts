import { QueryObserver, type QueryClient } from "@tanstack/svelte-query";
import { authClient } from "#lib/auth-client.ts";
import { cartQuery } from "#lib/components/cart/cart-query.ts";
import { ACCOUNT_SHAPE_KEY, account } from "./account.svelte.ts";

/** Loaded on idle: the auth client, the session and the cart count. */
export function loadAccount(queryClient: QueryClient) {
  const cart = new QueryObserver(queryClient, { ...cartQuery, enabled: false });
  cart.subscribe(({ data }) => {
    account.cartCount =
      data?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0;
  });

  let signingIn = false;
  authClient.useSession().subscribe(({ data, isPending }) => {
    if (isPending) return;
    const user = data?.user ?? null;
    account.user = user;
    account.pending = false;
    rememberShape(
      !user || user.isAnonymous ? "" : user.role === "admin" ? "admin" : "user",
    );
    cart.setOptions({ ...cartQuery, enabled: user !== null });

    // every visitor gets an anonymous session, so the cart has somewhere to live
    if (!user && !signingIn) {
      signingIn = true;
      void authClient.signIn.anonymous().then(({ error }) => {
        signingIn = false;
        if (error) return;
        // session-scoped queries that ran before the session existed failed with a 401 nothing retries
        for (const scope of ["carts", "checkout", "orders"]) {
          void queryClient.invalidateQueries({ queryKey: ["public", scope] });
        }
      });
    }
  });
}

function rememberShape(shape: string) {
  document.documentElement.dataset.account = shape;
  try {
    localStorage.setItem(ACCOUNT_SHAPE_KEY, shape);
  } catch {
    // storage blocked: the placeholder falls back to the sign-in button's size
  }
}
