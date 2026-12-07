# Gear Verse

A storefront and admin for gaming and audio gear. It is being ported from Next.js to SvelteKit 3 on the branch
`feat/sveltekit-migration`. The React app is kept under `legacy/` as the reference for behaviour, markup and copy.

## Read the docs before writing Svelte

SvelteKit 3 and Svelte 5 differ from older versions in ways that break code written from memory. Before writing,
read the part of https://svelte.dev/docs/kit/llms.txt (and https://svelte.dev/docs/svelte/llms.txt) that covers what
you are about to use. The differences that matter most here:

- There is no `svelte.config.js`. Configuration is passed to `sveltekit()` in `vite.config.ts`.
- `$lib` is gone. Imports use the subpath aliases in `package.json`: `#lib/*` is `src/lib/*`, `#server/*` is
  `src/server/*`. Add no other alias. These imports need the file extension (`#lib/whatsapp.ts`,
  `#lib/utils/index.ts`), or TypeScript cannot resolve them.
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
- The database in `.env` is the live one. Read from it freely. Never run a migration or a seed against it, and never
  run `bun run db:migrate` or `db:push`. The only writes allowed while testing are the ones an anonymous visitor makes
  by browsing: an anonymous session and items in its cart. Never place an order, submit a review or a product
  request, upload a file, or run an admin mutation. Check that those forms open and validate, and stop there.
- Never render a component inside `<svelte:head>`. In dev, Svelte loses its render context after one, and the next
  head element throws. Use plain elements, snippets, or a function with `{@html}` such as `jsonLdScript`.
- Never run `wrangler deploy`.
- Code style stays as the existing TypeScript has it: double quotes, two spaces, Prettier defaults.

## Commands

- `bun run dev` starts the Vite dev server.
- `DEV_ADMIN_EMAIL=<an admin's email> bun run dev` signs every request in as that user, for working on the admin
  without Google sign-in. Find an admin with a read of the `users` table. It works in dev only: `getSession()` in
  `#server/auth.ts` drops the branch from every build.
- `bun run build` builds the Worker. `bun run preview` serves that build in the local Workers runtime on port 4173.
- `bun run check` runs `svelte-check` over the whole project.
- `bun run gen` regenerates `worker-configuration.d.ts` after `wrangler.jsonc` changes.

## i18n

Paraglide compiles `messages/{locale}/{namespace}.json` into one function per message, imported as
`import { m } from "#lib/paraglide/messages.js"`. Each namespace file is listed in `project.inlang/settings.json`
under `pathPattern`, so a new namespace needs a line there. Edit the JSON by hand: inlang tools that save through the
SDK write every message into every listed file.

A key is the next-intl namespace and path joined with `_`, with `-` inside a segment also turned into `_`:

| next-intl                                                        | Paraglide                                                                    |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `t("details.loadingReviews")` in `products`                      | `m.products_details_loadingReviews()`                                        |
| `t("count", { count })` in `cart` (an ICU plural)                | `m.cart_count({ count })`                                                    |
| `t.rich("report.body", { number: () => <Link /> })` in `returns` | `<ParaglideMessage message={m.returns_report_body}>` with a `number` snippet |
| `t("categories.iems-dac.heading")` in `guides.categorySeo`       | `m.guides_categorySeo_categories_iems_dac_heading()`                         |

Rich text renders through `ParaglideMessage` from `@inlang/paraglide-js-svelte`, with one snippet per tag. A tag that
wraps text receives it as `children`. Never put a message through `{@html}`.

```svelte
<ParaglideMessage message={m.checkout_emptyCart}>
  {#snippet link({ children })}
    <a href={localizeHref("/products")}>{@render children?.()}</a>
  {/snippet}
</ParaglideMessage>
```

For a key chosen at runtime, map values to message functions (`{ "iems-dac": m.guides_categorySeo_categories_iems_dac_heading }`)
instead of building the key, so unused messages stay detectable and unused ones stay out of the bundle.

- `getLocale()` replaces `useLocale()` and `getLocale()` from next-intl, on the server and in the browser. A message
  takes a locale as its second argument: `m.cart_title({}, { locale: "ar" })`.
- `formatCurrency(amount)` and `formatDate(date)` in `src/lib/utils` use the current locale unless given one.
- `customerErrorMessage(error, fallback)` replaces the `useCustomerErrorMessage()` hook.
- `bun run check:messages` runs `inlang check` and the Arabic copy rules. It passes today.

### Links

`#lib/i18n/navigation.ts` holds what `~/i18n/navigation` offered:

- `localizeHref("/products")` for every internal link: "/products" on an English page, "/ar/products" on an Arabic one.
  Pass `{ locale }` to link to a given language. Use it with `goto` in place of `router.push`, and `invalidateAll()` in
  place of `router.refresh()`.
- `switchLocaleHref(page.url)` is the current page in the other language with its query. The link needs
  `data-sveltekit-reload`, because `<html lang dir>` and every message render for one locale.
- `LOCALE_NAMES`, `otherLocale()` and `getTextDirection(locale)` for the switcher and for `dir`.

The URL alone sets the locale. There is no locale cookie and no redirect of returning Arabic visitors from English URLs,
so one URL always renders the same HTML and can be cached.

## SEO

A public page builds its head in `+page.server.ts` and renders it with `seo.svelte`:

```ts
// +page.server.ts
export const load: PageServerLoad = ({ url }) => ({
  meta: pageMetadata({
    title: m.returns_metadata_title(),
    description: m.returns_metadata_description(),
    path: "/returns",
    origin: url.origin,
  }),
  jsonLd: [breadcrumbJsonLd(items, getLocale(), url.origin)],
});
```

```svelte
<!-- +page.svelte -->
<Seo meta={data.meta} jsonLd={data.jsonLd} />
```

- `pageMetadata` in `#lib/seo/metadata.ts` does what Next's metadata did for these pages: " | Gear Verse" after the title
  (unless `absoluteTitle: true`), canonical and Open Graph URL in the page's own locale, hreflang for en, ar and
  x-default, the site image unless `images` are given, and `robots` when set.
- The JSON-LD builders in `#lib/seo/structured-data.ts` take the origin as their last argument.
- The store's `OnlineStore` JSON-LD (`siteJsonLd`) is rendered by the root layout on every page. A page passes only
  its own JSON-LD to `seo.svelte`.
- The cart drawer is open while the URL has `?cart=true`. Open and close it with `setCartOpen` from
  `#lib/cart-drawer.ts`.
- Listing URLs with filter params (`isFacetedSearch` and `isListingPath` in `#lib/seo/faceted.ts`) are served with
  `X-Robots-Tag: noindex, follow`.

### Parity check

Every public page must match production. Build, serve the build, then compare:

```sh
bun run build
bun run preview
bun scripts/seo-parity.ts /returns /ar/returns
```

The script compares the status, `X-Robots-Tag`, `<html lang dir>`,
`<title>`, every meta tag, canonical and alternate links, and each JSON-LD block as parsed JSON, with both origins
replaced by `{origin}`. It prints `PASS` per page or each difference with both values, and exits 1 on any difference:

```
FAIL /ar/returns  1 difference
  <meta property=og:image:alt>
    prod:  Gear Verse: سماعات IEM ومنتجات جيمنج مستوردة في مصر
    local: GearVerse: سماعات IEM ومنتجات جيمنج مستوردة في مصر
```

Pass `--local <origin>` to compare against `bun run dev`, and `--all` to include `viewport`, `text-scale` and
`next-size-adjust`, which come from `src/app.html` or Next.js rather than the page.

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


## Design system

`/dev/ui` (and `/ar/dev/ui`) renders every primitive in both themes, under `bun run dev` only. Check a change to a
primitive there.

### Primitives

- `src/lib/components/ui/<name>` holds one primitive. Its classes are the legacy React component's, unchanged where
  they can be. Most sit on Bits UI. Drawer and toast sit on `@ui-sdk/svelte`. Label, separator, aspect-ratio and
  pagination are plain elements, so they ship no library code.
- To add one, run `bunx shadcn-svelte@latest add <name> --no-deps-install`, then `git checkout package.json bun.lock`
  (the CLI rewrites dependencies). Restyle it from the legacy file of the same name and delete that file.
- Import `#lib/utils/cn.ts` and `#lib/components/ui/<name>/index.ts` with the extension. The type checker does not
  resolve `#lib/*` without it, though Vite does.
- Variants use `tv` from `tailwind-variants/lite`. The full package ships its own merge engine; `cn` already merges.
- The custom variants in `src/lib/styles/shadcn.css` match Bits' attributes, so `data-open:`, `data-checked:` and
  `data-disabled:` work as in legacy. A Bits item reports keyboard focus as `data-highlighted`, not `:focus`.
- Base UI's CSS variables have Bits names: `--bits-<component>-content-transform-origin`,
  `--bits-<component>-anchor-width`, `--bits-<component>-content-available-height`.
- Keep `$app/navigation` out of shared components and the root layout. It pulls the client router (16 KB) into
  every page. `$app/state` costs about 2 KB.

### Overlays

- Toasts: `import { toast } from "#lib/components/ui/toast/index.js"`, then `toast.success("Saved")`,
  `toast.error(...)`, `toast.loading(...)`, `toast.promise(...)`, `toast.dismiss(id)`. The region mounts on the first
  call, so pages that never toast don't load it. It sits in the top layer, above any dialog or drawer.
- Dialog content ignores presses in the toast region, so closing a toast doesn't close the dialog under it.
- Drawer content sets `BitsConfig defaultPortalTo` to itself. A Select, menu or popover opened inside a drawer
  renders into the drawer, which then treats presses on it as inside.
- `Drawer.Root swipeDirection="left" | "right"` names the edge in LTR terms. RTL mirrors it.
- `DrawerDialog` is a drawer below 768px and a dialog above. Its server HTML is the dialog.

### Icons

- Icons compile to inline `<svg>` with unplugin-icons: `import Tick02Icon from "~icons/hugeicons/tick-02"`. Sets
  installed: `hugeicons`, `tabler`, `lucide`. A legacy `@hugeicons/core-free-icons` name maps to kebab case
  (`ArrowRight01Icon` is `arrow-right-01`). Browse names at https://icones.js.org.
- Pass `stroke-width="2"` where legacy passed `strokeWidth={2}`. Size comes from classes (`size-4`) or the parent's
  `[&_svg]` rules. Icons are `aria-hidden`. Label the control that holds them.
- `src/lib/icons-map.ts` maps a category's icon enum to its component.

### Images

`src/lib/components/store-image.svelte` renders product and brand images.

- Props: `src`, `alt`, `width` and `height` (default 640, the size it shows at), `layout` (`constrained`,
  `fullWidth`, `fixed`), `sizes`, `priority` (eager, `fetchpriority="high"`, no fade; use it for the LCP image),
  `unoptimized`.
- A production build loads images through Cloudflare's `/cdn-cgi/image/` with a srcset. `IMAGE_TRANSFORMS` at the
  top of the file is the one switch; off, or `unoptimized` on one image, loads the original URL. The local Workers
  runtime has no `/cdn-cgi/image/`, so `bun run preview` shows resized images as failed.
- Until it loads it shows a skeleton and fades in. If it fails it shows the "couldn't load" state.

### Theme

- mode-watcher sets `dark` on `<html>` before paint. It keeps next-themes' storage key `theme` and default `light`,
  so a visitor's saved choice carries over.
- Switch with `setMode("dark" | "light" | "system")` and read `mode.current` from `mode-watcher`.
- Colours are tokens in `src/routes/layout.css`, redefined under `.dark`. Style with the tokens, never raw colours.
- Fonts are self-hosted from `src/lib/fonts`. The layout preloads Geist latin, plus Noto Kufi Arabic under `/ar`.

## Storefront chrome

`src/routes/(public)/+layout.svelte` wraps every storefront page: skip link, navbar, footer and the cart drawer. Its
`+layout.server.ts` loads the categories menu (cached under the `categories-menu` tag), the WhatsApp number and the
social links.

- The server HTML never reads the session. `account` in `#lib/components/auth/account.svelte.ts` holds `pending`,
  `user` and `cartCount`. The browser fills it on idle from `account-loader.ts`, which reads the session, signs a
  visitor in anonymously and follows the cart count.
- The header keeps its size while that loads: an inline script sets `<html data-account="user|admin">` from
  `localStorage` before paint, so a returning visitor gets a slot the size of their avatar and of the admin link.
- The cart query key is `["public", "carts", "find"]` (`cart/cart-query.ts`). After a cart write, invalidate
  `["public", "carts"]` and the drawer and the badge both follow.
- Rarely used parts load when first opened, with `{#await import(...)}`: the search dialog and drawer, the mobile menu,
  the cart drawer, the sign-in dialog and the profile menu. Keep new chrome of that kind lazy.
- `closeOnBack(key)` in `#lib/hooks/close-on-back.svelte.ts` gives an overlay a history entry, so the back gesture
  closes it. `whenIdle(task)` in `#lib/hooks/when-idle.ts` runs work after load, when the browser is idle.
- `src/app.html` adds `<meta name="theme-color">` before paint from the saved theme and the root layout keeps it in
  step. Don't pass `themeColors` to ModeWatcher: production renders no such tag.
- lenis loads on idle for a fine pointer without reduced motion (`smooth-scroll.ts`). Sentry loads on idle from
  `src/hooks.client.ts`, only when `PUBLIC_SENTRY_DSN` is set.
- `.env` sets `NODE_ENV=development`, which makes `bun run build` a dev Svelte build. Measure JavaScript with
  `NODE_ENV=production bun run build`.
- Anonymous sign-in accepts only the origin in `PUBLIC_APP_URL`. On another port the visitor gets no session and the
  cart drawer stays on its loading state.
