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

## Admin

The admin lives at `/admin`, in English only, outside locale routing. `hooks.server.ts` 404s every admin route unless
the session is an admin's, so no admin HTML or data reaches anyone else. `src/routes/admin/+layout.server.ts` checks
again and gives pages `user` through `parent()`. Admin pages are per-user and not cached, so they may render session
data on the server. Strings are English, written in the components; admin copy has no Paraglide messages.

Section agents work in `src/routes/admin/<section>/`. `/admin/brands` and `/admin/users` are the worked examples. When a
section is done, delete its legacy files (`legacy/src/app/admin/<section>`, its tables, drawers, dialogs and forms).

### A section page

1. `<section>.ts` holds the row type (`RouterOutput[...]`), the URL schema, the procedure input and the query key.
2. `+page.server.ts` reads the URL with `parseQuery(schema, url.searchParams)` and calls the application layer
   (`app.admin.<router>.queries.<name>(input)`). It returns the input with the data.
3. `+page.svelte` reads the URL with `queryState(schema)`, queries tRPC with the load's data as `initialData` (only
   while the input still matches the loaded one) and `placeholderData: keepPreviousData`, builds a TanStack table and
   renders it in `ListGrid` inside `PageLayout`.
4. Row actions open one drawer or dialog per page, not one per row: keep `selected` and which dialog is open in page
   state. A form inside per row trips superforms' duplicate form id warning.
5. A mutation invalidates its router's queries: `queryClient.invalidateQueries({ queryKey: ["admin", "brands"] })`.
   An order change calls `refreshOrderViews(queryClient)` from `#lib/admin/list-queries.ts`. The application layer
   already expires the server cache after a write.

Forms validate in the browser with superforms in SPA mode and submit through tRPC, as in
`src/routes/admin/brands/brand-form.svelte`: `superForm(defaults(initial, zod4(schema)), { SPA: true, id, validators,
onUpdate: ({ form }) => form.valid && submit(form.data) })` with formsnap's `Form.Field`. Give each form a unique `id`.
`FormDrawer` puts the submit button in the drawer's footer with `form={formId}`.

```ts
// brands.ts
export const brandsInput = { pageSize: 500 };
export const brandsKey = ["admin", "brands", "getPage", brandsInput] as const;
export const brandsQuery = { q: string.default(""), sort: sortBy(["name", "productCount"]), page: integer.default(1) };

// +page.server.ts
export const load: PageServerLoad = async () => ({ brands: await app.admin.brands.queries.getPage(brandsInput) });
```

```svelte
<!-- +page.svelte -->
<script lang="ts">
  let { data }: PageProps = $props();
  const params = queryState(brandsQuery);
  const brands = createQuery(() => ({
    queryKey: brandsKey,
    queryFn: () => trpc.admin.brands.queries.getPage.query(brandsInput),
    initialData: data.brands,
  }));
  const table = createTable({
    features: dataGridFeatures,
    columns,
    get data() {
      return brands.data?.data ?? [];
    },
    getRowId: (row) => String(row.id),
    ...urlListState(params), // sort and page live in the URL
  });
</script>

<PageLayout title="Brands" contentWidth="table">
  {#snippet actions()}<AddBrandDrawer />{/snippet}
  <ListGrid {table} isFetching={brands.isFetching} noun={["brand", "brands"]} />
</PageLayout>
```

### URL state

`queryState(schema)` from `#lib/query-state.svelte.ts` is the nuqs of this app. The parsers are in
`#lib/query-params.ts`: `string`, `integer`, `number`, `boolean`, `oneOf(values)`, `arrayOf(parser)`, `sortBy(ids)`
("name.desc" as `{ id, desc }`), each with `.default(value)`. A value equal to its default stays out of the URL.

```ts
const params = queryState({ q: string.default(""), status: oneOf(orderStatuses), page: integer.default(1) });
params.status; // reactive, null when absent
params.set({ q: "aria", page: null }, { debounce: 300, replace: true }); // null returns a value to its default
params.href({ status: "SHIPPED" }); // a link to the current page with a change
```

- `set` is shallow by default: the URL changes without running load functions, and reads follow it, so Back and
  Forward restore the values. Pass `shallow: false` for a param the load reads.
- Changes show at once and reach the URL together, so several `set` calls in one handler make one history entry.
- A search box binds a writable `$derived` of the param and calls `set` with `debounce` and `replace` on input.
- The schemas shared between sections are in `#lib/admin/list-queries.ts`: `productsQuery`, `ordersQuery` (with
  `toOrdersFilter`) and `inventoryQuery`.

### Data grid

`DataGrid` (`#lib/components/data-grid/index.ts`) renders a TanStack Svelte Table v9 table built with
`dataGridFeatures`. `ListGrid` wraps it for a list page: loading skeleton, empty state, a stats bar under it, and
`onLoadMore` for infinite lists.

- Columns are `DataGridColumn<Row>[]`. `header: sortHeader("Products")` makes a sortable header. `meta` takes
  `headerTitle`, `headerClassName` and `cellClassName`.
- Render a component cell with `renderComponent(Cell, props)`, or a snippet declared in the markup with
  `renderSnippet(snippet, args)`.
- `selectColumn()` adds row checkboxes (give the table `enableRowSelection`). `DataGridRowHandle` and the `reorder`
  prop drag rows into a new order. `DataGridRowExpand` and the `expanded` snippet show a panel under a row.
- `onRowClick` fires on a click or Enter on the row, never on a control inside it.
- `DataGridPagination` goes in `ListGrid`'s `stats` snippet. `urlListState(params)` keeps sort and page in the URL; a
  list the server sorts and pages also passes `manualSorting` and `manualPagination`.

### Shared pieces

`src/lib/components/admin/` holds what more than one section uses:

- Layout: `page-layout.svelte` (title, actions, toolbar, `contentWidth` reading, full, fill or table),
  `save-bar.svelte`, `page-skeleton.svelte`. The shell and sidebar are `admin-shell.svelte` and
  `admin-sidebar.svelte`. The page header is 58px with its line, as tall as the sidebar header, and a toolbar row is
  54px, as tall as the sidebar's first group, so the lines under them run straight across the window. Keep toolbar
  controls 38px tall or less, and draw no other line under the header.
- Lists: `list-grid.svelte`, `list-stat.svelte`, `search-input.svelte` (`/` focuses it), `filter-pill.svelte` (a
  one-of filter). The filter chips for many-valued filters are `Filters` in `#lib/components/filters/index.ts`; a
  chip reaches the URL once it has a value.
- Overlays: `form-drawer.svelte` (side drawer on desktop, bottom drawer on phones) and `confirm-dialog.svelte`.
- Status: `order-status.ts` with `order-status-badge.svelte`, `payment-method-badge.svelte`, `arabic-status-badge.svelte`,
  `arabic-status-marker.svelte`, `mark-arabic-reviewed-button.svelte`.
- Actions: `copy-button.svelte` (and `Clipboard` in `#lib/admin/clipboard.svelte.ts`), `whatsapp-actions.svelte`.
- Drafts: `Drafts<T>` in `#lib/admin/drafts.svelte.ts` keeps unsaved forms in localStorage under the key the Next.js
  admin used, with `draft-selector.svelte` and `draft-status.svelte`. It loads in the browser only, so render what
  depends on it after hydration.

The rich-text editor is in `components/admin/editor` and the media library in `components/admin/media`.
