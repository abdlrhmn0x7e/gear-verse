import { env } from "~/env";

import { getCloudflareContext } from "@opennextjs/cloudflare";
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

// Workers refuse to reuse a socket another request opened, so each request (keyed by its Cloudflare context, created per request) gets its own client.
// Node (next dev, bun scripts) keeps one shared client.
const isWorker = globalThis.navigator?.userAgent === "Cloudflare-Workers";
const shared = isWorker ? undefined : createDb(env.DATABASE_URL);
const clients = new WeakMap<object, Db>();

function requestDb(): Db {
  if (shared) return shared;
  const context = getCloudflareContext();
  let client = clients.get(context);
  if (!client) {
    client = createDb(context.env.HYPERDRIVE.connectionString);
    clients.set(context, client);
  }
  return client;
}

// callers keep importing `db`; every property read resolves to the current request's client
export const db = new Proxy({} as Db, {
  get: (_, prop): unknown => Reflect.get(requestDb(), prop),
});

export type Tx = PgTransaction<
  PostgresJsQueryResultHKT,
  typeof schema,
  ExtractTablesWithRelations<typeof schema>
>;
