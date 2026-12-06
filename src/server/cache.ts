import { env, waitUntil } from "cloudflare:workers";
import { getRequestEvent } from "$app/server";
import superjson from "superjson";
import { perRequest } from "./request";

/**
 * The data cache, in place of Next's `"use cache"`. Entries live in the Workers cache of each data center, keyed by
 * the versions of their tags; KV (`CACHE_TAGS`) holds each tag's current version. Invalidating a tag writes it a new
 * version, so every key that named the old one is never read again and ages out.
 *
 * Cloudflare skips the Cache API on workers.dev hosts and `vite dev` emulates it with a cache that keeps nothing, so
 * there every read runs `load`. KV is eventually consistent: other data centers can serve the old version for up to a
 * minute after an invalidation.
 */

/** Every cache entry was expired by its tags; Next's `cacheLife` default here was one day between those. */
const MAX_AGE = 60 * 60 * 24;

// a tag with no KV entry has never been invalidated
const INITIAL_VERSION = "0";

/** Tag versions, read from KV at most once per request. */
const tagVersions = perRequest(() => new Map<string, Promise<string>>());

function readVersions(tags: string[]) {
  const versions = tagVersions();
  const missing = tags.filter((tag) => !versions.has(tag));
  if (missing.length > 0) {
    const read = env.CACHE_TAGS.get(missing);
    for (const tag of missing) {
      versions.set(
        tag,
        read.then((found) => found.get(tag) ?? INITIAL_VERSION),
      );
    }
  }
  return Promise.all(tags.map((tag) => versions.get(tag)!));
}

/**
 * Returns `load()`'s result from the cache, or runs it and caches the result until a tag in `tags` is invalidated or a
 * day passes. `key` names everything the result depends on, the locale included. A `load` that throws caches nothing.
 */
export async function cached<T>(
  key: string,
  tags: string[],
  load: () => Promise<T>,
): Promise<T> {
  const versions = await readVersions(tags);
  // the request's own origin, because the Workers cache is scoped to the zone serving the Worker
  const url = new URL(
    `/__cache/${encodeURIComponent(key)}`,
    getRequestEvent().url.origin,
  );
  tags.forEach((tag, i) => url.searchParams.set(tag, versions[i]!));
  const request = new Request(url);

  const cache = await caches.open("data");
  const hit = await cache.match(request);
  if (hit) return superjson.parse<T>(await hit.text());

  const value = await load();
  waitUntil(
    cache.put(
      request,
      new Response(superjson.stringify(value), {
        headers: { "cache-control": `public, max-age=${MAX_AGE}` },
      }),
    ),
  );
  return value;
}

/**
 * Expires everything cached under `tag`. The rest of this request already reads the new version, so a write followed
 * by a read in one request sees its own write.
 */
export async function invalidateCache(tag: string) {
  const version = crypto.randomUUID();
  tagVersions().set(tag, Promise.resolve(version));
  try {
    await env.CACHE_TAGS.put(tag, version);
  } catch (error) {
    // KV takes one write per key per second; the data was already written, so a failed expiry must not fail the write
    console.error(`Could not invalidate cache tag "${tag}"`, error);
  }
}
