# Gear Verse

A storefront and admin for gaming and audio gear. It is being ported from Next.js to SvelteKit 3 on the branch
`feat/sveltekit-migration`. The React app is kept under `legacy/` as the reference for behaviour, markup and copy.

## Read the docs before writing Svelte

SvelteKit 3 and Svelte 5 differ from older versions in ways that break code written from memory. Before writing,
read the part of https://svelte.dev/docs/kit/llms.txt (and https://svelte.dev/docs/svelte/llms.txt) that covers what
you are about to use. The differences that matter most here:

- There is no `svelte.config.js`. Configuration is passed to `sveltekit()` in `vite.config.ts`.
- `$lib` is gone. Imports use the subpath aliases in `package.json`: `#lib/*` is `src/lib/*`, `#server/*` is
  `src/server/*`. Add no other alias.
- Environment variables are declared in `src/env.ts` and imported from `$app/env/private` or `$app/env/public`.
  `$env/*` is deprecated.
- Cloudflare bindings come from `import { env, waitUntil } from "cloudflare:workers"`, not from `event.platform`.
- Any directory named `server`, and any `*.server.ts` file, is server-only. `src/server` is covered by that rule.
- Components use runes (`$props`, `$state`, `$derived`, `$effect`) and snippets. No `export let`, no slots, no stores.

## Layout

- `src/routes` holds pages and endpoints. `/` is English and `/ar` is Arabic. Paraglide's `reroute` hook strips the
  locale, so routes are written once, with no `[locale]` segment.
- `src/lib/components/ui` holds the shadcn-svelte primitives. `src/lib/components` holds shared components.
- `src/server` holds the tRPC routers, application layer, data access and database schema. It was carried over
  unchanged from the Next.js app and stays the only place that touches the database.
- `messages/` holds the Paraglide catalogs. `src/lib/paraglide` is generated and never edited.
- `legacy/` is reference only. Nothing imports from it and no tool checks it. When you finish porting a file, delete
  its original from `legacy/`, so what is left in `legacy/` is what is left to port.

## Rules

- Server-rendered HTML for a public page must be the same for every visitor. Session, cart and admin controls load
  in the browser after hydration, so the page can be cached at the edge.
- Public pages keep their URLs, titles, descriptions, canonical and hreflang links, Open Graph tags and JSON-LD
  exactly as the Next.js app renders them at https://gearverse-eg.com. Compare against that site.
- Storefront pages load data in `+page.server.ts` by calling the application layer in `src/server`. Client-side
  queries and mutations go through the existing tRPC routers.
- The database in `.env` is the live one. Read from it freely. Never run a migration, a seed, or any write against
  it, and never run `bun run db:migrate` or `db:push`.
- Never run `wrangler deploy`.
- Code style stays as the existing TypeScript has it: double quotes, two spaces, Prettier defaults.

## Commands

- `bun run dev` starts the Vite dev server.
- `bun run build` builds the Worker. `bun run preview` serves that build in the local Workers runtime on port 4173.
- `bun run check` runs `svelte-check` over the whole project.
- `bun run gen` regenerates `worker-configuration.d.ts` after `wrangler.jsonc` changes.

## Server layer on SvelteKit and Workers

- `bun run dev` and `bun run preview` go through `scripts/local-hyperdrive.ts`, which sets
  `CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE` from `DATABASE_URL` in `.env`. Wrangler's local Hyperdrive
  connects to that database, so nothing beyond `.env` is needed. Start either through `bun run`, not `vite dev` or
  `wrangler dev` directly.
- `#server/db` gives each Worker request its own Postgres client and keeps one shared client in Node and bun. Bun scripts
  run outside SvelteKit and read `DATABASE_URL` from `process.env`.
- `#server/request.ts` has `perRequest(create)`: one value per request, for anything that must not outlive it on Workers.
- Cached reads use `cached(key, tags, load)` from `#server/cache.ts`, the replacement for Next's `"use cache"`. Put
  everything the result depends on in `key`, the locale included. Expire entries with `invalidateCache(tag)` or the
  helpers in `#server/actions/cache.ts` after a write. Tag versions live in the `CACHE_TAGS` KV namespace. Entries live
  one day at most. The Workers cache keeps nothing under `vite dev` or on workers.dev hosts, so there every read loads.
- Better Auth is served by `src/routes/api/auth/[...all]/+server.ts`. Read the session on the server with `getSession()`
  from `#server/auth.ts`. `requireAuth()` and `requireAdmin()` throw a 404.
- The browser calls tRPC through `trpc` from `#lib/trpc.ts` with `@tanstack/svelte-query`. Query keys follow the
  procedure path, so a mutation can invalidate everything under one router:

```svelte
<script lang="ts">
  import { createMutation, createQuery, useQueryClient } from "@tanstack/svelte-query";
  import { trpc, type RouterInput } from "#lib/trpc.ts";

  const queryClient = useQueryClient();

  const brands = createQuery(() => ({
    queryKey: ["public", "brands", "findAll"],
    queryFn: () => trpc.public.brands.queries.findAll.query({}),
  }));

  const saveSettings = createMutation(() => ({
    mutationFn: (input: RouterInput["admin"]["settings"]["mutations"]["update"]) =>
      trpc.admin.settings.mutations.update.mutate(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin", "settings"] }),
  }));
</script>

{#each brands.data ?? [] as brand (brand.id)}
  <p>{brand.name}</p>
{/each}
```

  The root layout provides the client: `<QueryClientProvider client={makeQueryClient()}>` with `makeQueryClient` from
  `#lib/trpc.ts`.
