import type { QueryClient } from "@tanstack/svelte-query";
import type { User } from "#lib/auth-client.ts";
import { whenIdle } from "#lib/hooks/when-idle.ts";

/**
 * Who's browsing and what's in their cart, for the navbar. Public pages render the same HTML for everyone, so this
 * loads in the browser once the page is idle; until then `pending` holds the account controls' space.
 */
export const account = $state<{
  pending: boolean;
  /** anonymous for a visitor who hasn't signed in: their cart hangs off that session */
  user: User | null;
  cartCount: number;
}>({ pending: true, user: null, cartCount: 0 });

/** Someone signed in with Google, as opposed to the anonymous session every visitor gets. */
export function signedInUser() {
  return account.user && !account.user.isAnonymous ? account.user : null;
}

let started = false;

export function startAccount(queryClient: QueryClient) {
  if (started) return;
  started = true;
  whenIdle(() => {
    void import("./account-loader.ts").then(({ loadAccount }) =>
      loadAccount(queryClient),
    );
  });
}

/**
 * What the account controls will be, set on <html data-account> before first paint from the last visit, so the
 * placeholder they hold has the right size and nothing moves when the session arrives.
 */
export const ACCOUNT_SHAPE_KEY = "account";
export const accountShapeScript = `<script>try{document.documentElement.dataset.account=localStorage.getItem("${ACCOUNT_SHAPE_KEY}")||""}catch(e){}</script>`;
