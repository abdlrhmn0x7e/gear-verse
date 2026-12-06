import { QueryClient } from "@tanstack/svelte-query";
import { createTRPCClient, httpBatchLink, routerType } from "@trpc/client";
import type { inferRouterInputs, inferRouterOutputs } from "@trpc/server";
import superjson from "superjson";
import type { AppRouter } from "#server/api/_app.ts";

/**
 * The browser's tRPC client. Pair it with @tanstack/svelte-query: `queryFn` and `mutationFn` call it, and query keys
 * follow the procedure path, so `["public", "products", ...]` invalidates every public product query. See AGENTS.md.
 * Server code calls the application layer in src/server instead.
 */
export const trpc = createTRPCClient({
  router: routerType<AppRouter>(),
  links: [httpBatchLink({ url: "/api/trpc", transformer: superjson })],
});

/** For the root layout's QueryClientProvider. */
export function makeQueryClient() {
  return new QueryClient({
    defaultOptions: { queries: { staleTime: 30 * 1000 } },
  });
}

export type RouterInput = inferRouterInputs<AppRouter>;
export type RouterOutput = inferRouterOutputs<AppRouter>;
