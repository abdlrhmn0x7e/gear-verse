import { dev } from "$app/env";
import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { appRouter } from "#server/api/_app.ts";
import { createTRPCContext } from "#server/api/init.ts";
import type { RequestHandler } from "./$types";

const handler: RequestHandler = ({ request }) =>
  fetchRequestHandler({
    endpoint: "/api/trpc",
    req: request,
    router: appRouter,
    createContext: createTRPCContext,
    onError: dev
      ? ({ path, error }) => {
          console.error(
            `❌ tRPC failed on ${path ?? "<no-path>"}: ${error.message}`,
          );
        }
      : undefined,
  });

export { handler as GET, handler as POST };
