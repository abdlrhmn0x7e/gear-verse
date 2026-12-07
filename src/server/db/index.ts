import type { ExtractTablesWithRelations } from "drizzle-orm";
import type { PgTransaction } from "drizzle-orm/pg-core";
import {
  drizzle,
  type PostgresJsQueryResultHKT,
} from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

type Db = ReturnType<typeof createDb>;

function createDb(url: string) {
  return drizzle(postgres(url, { max: 5, fetch_types: false }), {
    schema,
  });
}

// bun scripts run outside SvelteKit and Workers, where neither module resolves; they read DATABASE_URL instead
const runtime = await Promise.all([
  import("cloudflare:workers"),
  import("#server/request.ts"),
]).catch(() => undefined);

// Workers refuse to reuse a socket another request opened, so each request gets its own client.
// Node (vite dev) and bun scripts keep one shared client.
const isWorker = globalThis.navigator?.userAgent === "Cloudflare-Workers";
let shared: Db | undefined;
const requestDb =
  runtime && isWorker
    ? runtime[1].perRequest(() =>
        createDb(runtime[0].env.HYPERDRIVE.connectionString),
      )
    : () =>
        (shared ??= createDb(
          runtime?.[0].env.HYPERDRIVE.connectionString ??
            process.env.DATABASE_URL!,
        ));

// callers keep importing `db`; every property read resolves to the current request's client
export const db = new Proxy({} as Db, {
  get: (_, prop): unknown => Reflect.get(requestDb(), prop),
});

export type Tx = PgTransaction<
  PostgresJsQueryResultHKT,
  typeof schema,
  ExtractTablesWithRelations<typeof schema>
>;
