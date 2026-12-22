# Gear Verse

A storefront and admin for gaming and audio gear, on SvelteKit 3 and Cloudflare Workers. It was ported from Next.js on
the branch `feat/sveltekit-migration`, which https://gearverse-eg.com has run since 2026-12-07 and which was merged
into `main` that day (PR #60). `legacy/root` keeps the old Next.js config files for reference.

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
- Public pages keep their URLs, titles, descriptions, canonical and hreflang links, Open Graph tags and JSON-LD as
  https://gearverse-eg.com serves them. A change to any of them is deliberate, never a side effect: compare a local
  build against the live site with the parity check below.
- Storefront pages load data in `+page.server.ts` by calling the application layer in `src/server`. Client-side
  queries and mutations go through the existing tRPC routers.
- The database in `.env` is the live one. Read from it freely. Never run a migration or a seed against it, and never
  run `bun run db:migrate` or `db:push`. The only writes allowed while testing are the ones an anonymous visitor makes
  by browsing: an anonymous session and items in its cart. Never place an order, submit a review or a product
  request, upload a file, or run an admin mutation. Check that those forms open and validate, and stop there.
- Never render a component inside `<svelte:head>`. In dev, Svelte loses its render context after one, and the next
  head element throws. Use plain elements, snippets, or a function with `{@html}` such as `jsonLdScript`.
- Never run `wrangler deploy` or `bun run deploy:live`. `deploy:live` builds for https://gearverse-eg.com and deploys
  the live Worker `gear-verse` from `wrangler.live.jsonc`. The lead runs it, and only when the owner says to.
  `wrangler.jsonc` is the old preview Worker `gear-verse-svelte`, which has no hostname now; it serves `bun run dev`
  and `bun run preview`.
- `wrangler.live.jsonc` routes `www.gearverse-eg.com/*` to the Worker, and `handleRedirects` in `src/hooks.server.ts`
  sends www and plain http to `https://gearverse-eg.com`. SvelteKit's cross-site form check runs in the same file
  (`handleCrossSiteForms`), so the OAuth token endpoints can be exempt from it.
- The live Worker still exports the Next.js Worker's Durable Object class as a stub (`scripts/next-cache-stub.js`), so
  `wrangler rollback 1eb1e318-211c-40c6-b3a7-d003cb8133b7 --name gear-verse` can return to the last Next.js version.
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

  The root layout creates the `QueryClient` and provides it. It does not import `#lib/trpc.ts`, which would put the
  tRPC client in every page's first load.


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
- Whatever opens inside a drawer is a drawer stacked over it, never a dialog: `Drawer.Root`, `DrawerDialog` and the
  admin's `ConfirmDialog` read the drawer around them (`getDrawer` in `ui/drawer/context.ts`) and take its edge. The one
  underneath scales down and its edge shows. Set a side drawer's width with `[--drawer-width:36rem]` on
  `Drawer.Content`; the drawers inside inherit it, so the stack lines up. Keep a nested drawer mounted while it closes:
  one removed while open leaves the drawer under it scaled down.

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

## Admin editor and media

`/dev/admin-editor` shows all four on live data under `bun run dev`, with a round trip of every stored description. A
production build serves it as a 404.

### Editor

`#lib/components/admin/editor/index.ts` exports `Editor`, the product description editor on `@tiptap/core`. It reads and
writes the same Tiptap JSON the legacy editor did. Its toolbar follows the selection. It is destroyed on unmount.

- `content`: the stored Tiptap JSON, read once at start. `{}` (a new product) starts an empty document.
- `onUpdate(json)`: the document after every change.
- `arabic`: sets `dir="rtl"` and `lang="ar"` on the editable root only, so nothing extra is stored in the JSON.
- `label`: the accessible name of the editable area.
- Images dropped or pasted into it are uploaded and land where they were dropped. The toolbar's image button opens the
  media dialog with a store of its own.
- Import it only from admin pages. Tiptap adds about 125 KB gzipped, and the storefront must not load it.

```svelte
<Editor content={product.description} label="Description" onUpdate={(json) => (description = json)} />
<Editor content={product.descriptionAr} arabic label="Arabic description" onUpdate={(json) => (descriptionAr = json)} />
```

`createVerseEditor` in `#lib/editor/verse-editor.ts` builds the same editor without the UI, for tests and scripts.

### Media

`#lib/components/admin/media/index.ts` exports the dialog, the dropzones, the store and the upload helpers.

- `MediaStore` holds a form's picked media as `$state`: `selected` (`{ mediaId, url }[]`), `maxFiles`, `full`,
  `add`, `remove`, `toggle`. `setMediaStore(new MediaStore({ selected, maxFiles }))` gives a form its own. A
  `MediaDialog` or `FileDropzone` inside it shares that store. One outside any store makes its own.
- `MediaDialog` props: `open` (bindable), `onSelect(media)` when the admin presses Done, `tooltip`, and a `trigger`
  snippet that spreads `props` on its button. It browses, searches by name, lists or grids, previews, and uploads.
- `Dropzone` checks files and uploads nothing. Props: `onFiles(files)` for the files that passed, `onReject(rejections)`
  (defaults to a toast), `multiple`, `disabled`, `uploading`, `progress` (0 to 1), `types`, `accept`, `maxSize` (bytes,
  10 MB by default), an `actions` snippet for buttons beside its own, and `paste`, which also takes files pasted
  anywhere on the page (the media dialog sets it, so Ctrl+V uploads a copied image). Without `paste`, a dropzone
  takes a paste only while the pointer is over it.
- `FileDropzone` is the product form's field: a `Dropzone` that uploads, a "Select existing" dialog, and with `showFiles`
  the picked thumbnails with remove buttons. `onChange(media)` hears the media just uploaded or picked, or what is left
  after a removal.
- `uploadFiles(files, onProgress)` PUTs each file to `/admin/media/upload` with progress, then records them with
  `admin.media.mutations.createMany`. The route checks the type and size and passes the file to S3 from the server,
  so uploads don't depend on the bucket's CORS naming the site's origin. `createUploadMutation()` wraps it for components and invalidates
  `["admin", "media"]`. An upload writes to the live bucket and database, so never run one while testing.

```svelte
<script lang="ts">
  import { FileDropzone, MediaDialog, MediaStore, setMediaStore } from "#lib/components/admin/media/index.ts";

  const store = setMediaStore(new MediaStore({ selected: product.media, maxFiles: 10 }));
</script>

<FileDropzone showFiles onChange={() => (form.media = store.selected)} />

<MediaDialog tooltip="Pick media" onSelect={(media) => (form.media = media)}>
  {#snippet trigger({ props })}
    <Button variant="outline" {...props}>Select media</Button>
  {/snippet}
</MediaDialog>
```

### Sortable

`#lib/components/admin/sortable/index.ts` exports `Sortable`, a list or grid reordered by pointer or keyboard, on
`createReorder` from `@ui-sdk/core`. Focus an item (or its handle), press Space, move it with the arrows, Home or End,
and press Space to drop it or Escape to cancel. Screen readers hear each move.

- `items` (bindable) and `getKey(item)`. `onReorder(items)` hears the new order.
- `orientation`: `vertical` (default), `horizontal`, or `grid` for items that wrap.
- `handle`: drag by a grip button instead of the whole item, for items that hold their own controls. The `item` snippet
  receives it as `handle` and renders it with `{@render handle?.()}`.
- `getLabel(item)`: what screen readers call the item. `aria-label` names the list.
- `class`, `itemClass` and `handleClass` style the list, each item and the grip.
- `preview`: drag a copy above the page, so an item can leave a scrolling container. `onDragOutside(item, point)` and
  `onDropOutside(item, point)` hear a drag that leaves the list; return `true` from the drop when the item went
  somewhere, so it doesn't fly back.

```svelte
<Sortable bind:items={media} getKey={(m) => m.mediaId} getLabel={(m) => `Image ${m.mediaId}`} orientation="grid" aria-label="Product media" class="flex flex-wrap gap-2">
  {#snippet item(m, { index })}
    <StoreImage src={m.url} alt="" width={128} height={128} />
  {/snippet}
</Sortable>

<Sortable bind:items={variants} getKey={(v) => v.id} getLabel={(v) => v.name} handle aria-label="Variants">
  {#snippet item(v, { handle })}
    <div class="flex items-center gap-3">{@render handle?.()} {v.name}</div>
  {/snippet}
</Sortable>
```

## Product components

Shared storefront pieces live in `src/lib/components/products`, `reviews`, `trust` and `payment`, with the product
logic that is not markup in `src/lib/products`. Prop names follow the legacy React components.

### Product logic (`src/lib/products`)

- `selection.svelte.ts`: `ProductSelection` holds the chosen option values. It opens on `openingVariant` from
  `stock.ts`: the variant at the price the store's card shows (the lowest), and among equals the first in stock, else
  the first, in the admin's option order. It derives `variant`, `price` and `stock`. Share it
  with `setProductSelection(new ProductSelection(product))`; `getProductSelection()` and `hasProductSelection()` read
  it. The selection is not in the URL, as in legacy.
- `stock.ts`: `getStockState(stock, allowBackorder, comingSoon)` returns `in-stock`, `low` (under 4), `out`, `backorder`, `coming-soon` or
  `unselected`; `canPurchase(state)`; `getDiscountPercentage(price, strikeThroughPrice)`.
- `comingSoon` means a shipment is already on its way to Egypt. Customers can reserve valid variants through normal
  checkout regardless of stock or `allowBackorder`. The full line is recorded in `backorderedQuantity` without taking
  local stock. Removing the flag restores normal behavior. Do not quote the regular sourcing time for reservations.
- `cart.ts`: `createCartQuery()` (key `["public", "carts", "find"]`), `createAddToCart()`, `createRemoveFromCart()`,
  `findCartLine()`. Writes sign a visitor without a session in anonymously first (`withSession`), and add-to-cart
  calls `carts.find` once when the new session has no cart yet.
- `product-page.server.ts`: `getProductPage(slug, locale)` (cached; null for a missing, draft or archived product),
  `loadProductDetails(slug, locale, preview)` for the admin preview, and `renderDescription(json)`, which turns the
  Tiptap JSON into HTML on the server so no editor code reaches the browser.

### Components

| Component                                    | Props                                                                                         |
| -------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `products/product-card.svelte`               | `product` (a `getPage` item, `ProductCardItem`), `sizes`, `eager` (first card above the fold) |
| `products/product-card-skeleton.svelte`      | none                                                                                          |
| `products/product-row.svelte`, `-item`       | `class`, `children`: a scrolling row of cards                                                 |
| `products/product-carousel.svelte`, `-item`  | `label`, `rows` (1 or 2), `class`, `children`                                                 |
| `products/store-tile.svelte`                 | `class`: the "shop everything" tile at the end of a grid                                      |
| `products/product-details.svelte`            | `product`, `categoryPath`, `descriptionHtml`, `related` (from `getProductPage`), `slug`, `whatsappNumber`, `preview`, `ratings` (the product's own reviews, summed up under the title), `reviews` snippet |
| `products/product-gallery.svelte`            | `media`, `variantPhotos`, `title`; leads with the opening variant's photo and scrolls to the selected one's |
| `products/product-variant-selector.svelte`   | none; reads the selection                                                                     |
| `products/product-price.svelte`              | `originalPrice`, `strikeThroughPrice`, `size` (`lg`, `sm`); uses the selection's price when one is set |
| `products/stock-status.svelte`               | `state` (a `StockState`)                                                                      |
| `products/purchase-panel.svelte`             | `productId`, `productTitle`, `price`, `strikeThroughPrice`, `showActions`; adds the phone buy bar |
| `products/add-to-cart-button.svelte`         | `productId`, `productTitle`, `disabled`; becomes a quantity stepper and "View cart" once added |
| `products/buy-now-button.svelte`             | `productId`, `disabled`, `disabledLabel`, `size`, `class`                                     |
| `products/quantity-stepper.svelte`           | `quantity`, `itemLabel`, `onDecrement`, `onIncrement`, `canIncrement`, `pending`              |
| `reviews/reviews.svelte`                     | `reviews` (the product's own, newest first), `otherReviews` (featured ones, shown while it has none) |
| `reviews/review-card.svelte`                 | `review`, `showProduct` (names and links the product), `clamp`, `class`                      |
| `reviews/review-breakdown.svelte`            | `reviews` (at least one): a bar per star rating, 5 to 1, with how many gave it                |
| `reviews/review-summary.svelte`              | `average`, `count` (at least one), from `summarizeRatings(reviews)` in `#lib/reviews/review.ts` |
| `reviews/star-rating.svelte`                 | `rating`, `size`                                                                              |
| `reviews/review-form.svelte`                 | `onSent`; posts to the action of the page it is on                                            |
| `trust/trust-promises-panel.svelte`          | `backorder` (delivery shows the sourcing time, as the product page does for a backorder item), `class` |
| `payment/pay-on-delivery.svelte`             | `label`, `note` (`null` hides it), `class`                                                    |
| `product-description.svelte`                 | `html` (from `renderDescription`), `english`, `class`                                         |
| `image-with-fallback.svelte`                 | `store-image` props with a nullable `src`; shows an icon without one                          |
| `heading.svelte`                             | `level`, `as`, `class`                                                                        |
| `max-width-wrapper.svelte`, `spinner.svelte`, `load-more.svelte`, `payment-method.svelte`, `order-icon.svelte` | as in legacy |

```svelte
<script lang="ts">
  import ProductCard, { productGridClassName } from "#lib/components/products/product-card.svelte";

  let { data } = $props();
</script>

<ul class={productGridClassName}>
  {#each data.products as product, index (product.id)}
    <li><ProductCard {product} eager={index === 0} /></li>
  {/each}
</ul>
```

- The product page wraps `ProductDetails` in `{#key data.product.id}`, so following a related product starts a new
  selection.
- `#reviews-heading` links to a product's reviews. Product cards show a rating and count only when that product has
  approved reviews.
- The policy rows are native `<details name="policies">`, so they ship no JavaScript.

## Buyer reviews

Only a buyer can review, through a single-use link an admin sends them, or in a chat, from which an admin types the
review in. There is no account in it and nothing is sent automatically.

- One `buyer_reviews` row is both the link and the review: created as `INVITED` with a random token and 90 days to run,
  filled in by the buyer (`PENDING`), then `APPROVED` or `REJECTED`. Checks on the table keep a row past `INVITED`
  complete and only an approved one featured. The old `reviews` table is unused and stays for a rollback.
- `(protected)/review/[token]` is the form. Opening it never spends the link, because WhatsApp fetches every link it
  previews. The action spends it in one transaction with the row locked: a second send finds it used, and a failed
  photo upload leaves it open. The token is a secret, so keep it and the order out of every public query.
- "Add review" (`add-review-drawer.svelte`) is for a review sent in a chat. It opens from `/admin/reviews`, from an
  order's product and from an unused link, which it spends so nobody reviews twice. The review is `APPROVED` at once,
  dated the day it was sent. Agents never write or guess the words or the stars.
- "Edit" on a review opens the same form and changes anything it says. The first edit keeps what the customer sent in
  `original`, which only admins see.
- Both forms use `star-input`, `governorate-select` and `photo-picker` from `components/reviews`. The admin's photos go
  through `/admin/media/upload`.
- Photos are shrunk in the browser (`#lib/reviews/shrink-photo.ts`), which also drops the location in them, and checked
  by their bytes on the server. Limits are in `#lib/reviews/review.ts`.
- `#lib/reviews/reviews.server.ts` has the cached public reads, all under the `reviews` tag and approved only. The admin
  mutations expire it.
- A backorder review shows the days from confirmation to delivery, or just "Backorder" when a date is missing. Orders
  save both dates as their status changes (`#server/data-access/common/status-dates.ts`, checked by
  `status-dates-check.ts`), a link copies them, and an admin can correct them on the review.
- An order gets one link per product, once the customer has received it, and with several products also one link for all
  of them together. A chat order's link is made at `/admin/reviews` with no order.
- A whole-order review is one row with `product_ids` in place of `product_id`. It shows on each product's page and card
  rating, counts once everywhere else, and stays out of the product JSON-LD, because Google takes ratings of one item
  only. A customer uses one kind or the other: a review of either kind closes the order's unused links of the other
  (`closeOtherLinks`). Read what a review is about with `reviewProducts` and `isAbout` in
  `#server/data-access/common/review-products.ts`, never from `product_id`.
- The WhatsApp message that asks for a review is edited in Store settings, in Arabic and English, with `{{links}}` where
  the products and links go. The defaults are in `#lib/reviews/review-message.ts`.
- Show the Google button to everyone after a review, whatever they rated: Google forbids picking happy customers. It
  appears once its link is saved in Store settings. Right after sending, `share-on-google.svelte` copies what they wrote
  and opens Google on the same press. Never tell them which stars to pick there.
- The home page shows the newest 6 featured reviews, from the first one on (`landing/testimonials.svelte`). The average
  above them covers every approved review, so featuring only the best ones can't raise it.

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
- lenis loads on idle for a fine pointer without reduced motion (`smooth-scroll.ts`).
- Anonymous sign-in accepts only the origin in `PUBLIC_APP_URL`. On another port the visitor gets no session and the
  cart drawer stays on its loading state.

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

## Guides, request and connect

- `/guides` and `/guides/[slug]` read their config (slugs, dates, featured category, section order, related guides)
  from `#lib/seo/guides.ts`, which the sitemap also reads, and their copy from `GUIDE_COPY` in `#lib/guides/copy.ts`,
  a table of message functions per slug. The load resolves the copy to strings, so the article text travels in the
  page data and never in a JavaScript chunk. A new guide needs an entry in both, plus its messages.
- The "in stock" row under a guide is the featured category's newest four products, cached under `recent-products`,
  `sitemap` and `categories-menu`.
- `/request?item=…` is a 307 into a WhatsApp chat in the URL's language, or to `/#faq` (`/ar#faq`) when the store has
  no number. Its `Location` is serialized as `Response.redirect` did, so `'` becomes `%27` as in production.
- `/connect/*` is English only, as in production: `reroute` in `src/hooks.ts` leaves `/ar/connect/…` unstripped, so it
  reaches the storefront catch-all and 404s. The connect layout adds `robots: noindex, nofollow`. `/connect/denied`
  reads the session to name a signed-in non-admin, so its HTML is per visitor, like the other connect routes.

## Landing page

`src/routes/(public)/+page.svelte` is the home page at `/` and `/ar`. Its sections live in `src/lib/components/landing`,
one file per legacy component: `hero`, `more-products`, `category-bento`, `why-us`, `testimonials`, `faq`,
`request-section`, `brands` and `section-header`. The trust strip is inline in the page.

- `getHomePage(locale)` in `#lib/landing/home-page.server.ts` loads everything in one cached entry,
  `home-page:<locale>`, under the `recent-products`, `categories-menu` and `brands` tags, plus the featured reviews
  (`reviews` tag). Components take its slices as props, typed with `HomePage`.
- The page passes no JSON-LD; production's home page has only the layout's `OnlineStore` block. The title is absolute.
- The FAQ is native `<details name="faq">` with the accordion's classes, as the product page's policy rows are, so it
  ships no accordion code. Answers are message functions mapped in `FAQ_ITEMS`; their `request`, `policy` and
  `whatsapp` tags render as snippets.
- The request form is a plain GET to `localizeHref("/request")` with `item`, opening in a new tab. The chat beside it
  reveals on scroll through the `revealOnView` attachment (an IntersectionObserver that sets `data-shown`). The legacy
  `Message` and `Bubble` primitives were used only here; their classes are inlined and they were not ported.
- The page's own first-load JavaScript is about 23 KB gzipped over `/returns`: the page node (about 14 KB, a third of
  it the copy of both locales), `store-image` and the product card. Most of the rest is hydration of static markup.

## Checkout and orders

`/checkout`, `/checkout/success?orderId=…` and `/orders` (and their `/ar` twins) live in `src/routes/(public)/(protected)`.
They are per visitor and never cached: the group's layout sends `cache-control: private, no-cache, no-store`, renders
`robots: noindex, nofollow` with the site title, and each load 404s without a session (production shows the same
not-found page, with status 200 because Next streams its loading shell first). The loads read the cart, the saved
addresses and the first page of orders on the server, as production does.

- `checkout/+page.svelte` holds the cart query (`["public", "carts", "find"]`, the load's cart as `initialData`), the
  stock check (an out-of-stock or short line disables Place order; a backorder line explains the wait), the governorate
  the summary prices shipping for, and `checkout.mutations.complete`, which goes to the success page.
- `/checkout/success` with a missing or non-numeric id is a 404. An empty id, `0` or another visitor's order is the
  error page, as on production.
- `/orders?orderId=37` opens that order's drawer. `openOrder(id)` and `closeOrder()` in `#lib/orders/order-drawer.ts`
  push and pop a shallow history entry, so Back closes it; one opened from a link closes in place.
- Customers can edit their own delivery address on the success page and in the orders drawer while the order is
  PENDING or CONTACTED and no line is confirmed separately. The server checks ownership and status under lock.
  Admins can edit at any status in Edit order. The new address is hidden from the address book with `deletedAt`
  and belongs to this order only. Changing governorate reprices shipping unless the order predates fixed fees.
- `#lib/orders/status.ts` has the order types, `ORDER_STATUS`, `orderNextStep`, `orderTimeline` and `nextSteps`.
  `#lib/checkout/governorates.ts` maps each governorate to its message.

| Component                               | Props                                                                                             |
| --------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `forms/address-form.svelte`             | `id` (default `address-form`), `onSubmit(values)`, `onGovernorateChange(governorate)`, `class`    |
| `forms/form-item.svelte`                | `id`, `label`, `error`, `description`, `class`; `children` gets the control's `id` and aria props |
| `forms/location-field.svelte`           | `value`, `onChange(coordinates)`, `onAddressFound(result)`; the map loads on first open           |
| `checkout/checkout-form.svelte`         | `paymentMethod` (bindable), `initialAddresses`, `initialEmail`, `onSubmit(input)`, `onGovernorateChange(governorate)` |
| `checkout/add-address-dialog.svelte`    | `open` (bindable), `pending`, `onSubmit(values)`                                                  |
| `checkout/delete-address-dialog.svelte` | `address`, `open` (bindable), `onConfirm`                                                         |
| `checkout/order-summary.svelte`         | `cart`, `subtotal`, `governorate`, `paymentMethod`, `isMobile`                                    |
| `checkout/order-totals.svelte`          | `subtotal`, `governorate`, `paymentMethod`, `deliveryNote` show one payment breakdown and delivery estimate |
| `orders/order-cards.svelte`             | `isGuest`, `firstPage`                                                                            |
| `orders/order-details.svelte`           | `order`, `whatsappNumber`, `headingLevel`, `class`                                                |
| `orders/orders-drawer.svelte`           | `whatsappNumber`; reads `?orderId`                                                                |

`AddressForm` validates with `createAddressInputSchema`, the schema the server checks, and shows each error translated.
It renders a `<form id={id}>` with no button, so the submit button can sit anywhere, such as a dialog footer, with
`form={id}`. `onSubmit` receives the parsed `CreateAddressInput` (the phone in E.164). A pin dropped on the map fills
the empty fields from the reverse geocode and leaves typed ones alone.

The admin's add-address drawer (`#lib/components/admin/orders/add-address-drawer.svelte`) uses `AddressForm` with its
own `id` and calls `admin.addresses` from `onSubmit`. Its copy comes from Paraglide, so on `/admin` it renders in
English. It pulls in libphonenumber's metadata (about 30 KB gzipped) through the phone schema, as legacy did.

First-load JavaScript is about 148 KB gzipped over `/returns` for `/checkout` (the address form with libphonenumber,
zod, the tRPC client, the Select primitive) and about 102 KB for `/orders` (tRPC, the drawer). Production's
`/checkout` is 675 KB in all; this one is 252 KB. The map (maplibre, about 290 KB) and the add-address and delete
dialogs load when first opened.

## Admin orders

`/admin/orders` is the list. Its URL params are legacy's: `search`, `status`, `placed`, the sort, `orderId` (the drawer),
`editId` (the edit drawer over it) and `create`. The pieces other sections reuse live in
`src/lib/components/admin/orders`, with the logic that is not markup in `src/lib/admin/orders`.

- `NextStatusButton` (`next-status-button.svelte`): `order: { id, status, trackingNumber? }`. Moves the order one step
  along `nextOrderStatus` ("Mark contacted", "Confirm", "Ship", "Deliver") and renders nothing for a final status. Ship
  asks for the Aramex tracking number first. It toasts, calls `refreshOrderViews`, and stops the click from reaching a
  clickable row. `onUpdated()` runs after the save, for a page that renders the order from load data (the dashboard
  passes `invalidateAll`).
- `OrderDrawer` (`order-drawer.svelte`): `orderId` and `editId` (numbers or null; it is open while either is set),
  `onClose()`, `onEdit(id)` and `onEditClose()`. It loads the order itself and holds its own delete dialog and lazy
  edit and rename drawers, so a page only keeps the ids, in the URL or in state:

```svelte
<script lang="ts">
  let orderId = $state<number | null>(null);
  let editId = $state<number | null>(null);
</script>

{#if (orderId ?? editId) !== null}
  {#await import("#lib/components/admin/orders/order-drawer.svelte") then { default: OrderDrawer }}
    <OrderDrawer {orderId} {editId} onClose={() => (orderId = editId = null)} onEdit={(id) => (editId = id)} onEditClose={() => (editId = null)} />
  {/await}
{/if}
```

- `OrderActions` is the row menu, `DeleteOrderDialog` the confirm, `ItemStatusSelect` one line's own status.
- An admin's new order or edit never fails for lack of stock: added units take what stock holds and the rest go on
  backorder (`backorderedAfterEdit` in `#server/data-access/common/stock-diff.ts`, checked by `stock-diff-check.ts`),
  whether or not the product has `allowBackorder`, which is the storefront's rule.
- The customer picker lists registered accounts and guests an admin has named (`users.queries.getPage`). A guest
  still called "Anonymous" stays out.
- The order form keeps plain `$state` and validates with `createOrderFormSchema` or `editOrderFormSchema` from
  `#lib/admin/orders/order-form.ts`, not superforms, so an edit sends what legacy's dirty fields sent: `{ id }` plus each
  field whose input changed, and `items` whole, without line ids, when any line changed. The server prices the order;
  the form computes no totals. `bun src/lib/admin/orders/order-form-check.ts` checks the payloads.
- The drawers, the forms, the three comboboxes and the dialogs load on first use. The customer and address drawers open
  from the comboboxes' footers and stack over the form's drawer.
- `Drawer.Root` refuses an Escape close while a Bits popover, select, menu or dialog is open inside it, so Escape closes
  the top layer only.
- First load is about 286 KB gzipped, 125 KB of it over the admin layouts (brands is 159 KB, users 175 KB). On demand,
  gzipped and over the page: the order drawer 49 KB, the create drawer 118 KB, the edit drawer 120 KB, the rename drawer
  51 KB, the delete dialog 2 KB.

## Admin dashboard and inventory

- `/admin` renders every panel on the server from one load that calls `app.admin.dashboard.queries.*`. The range is
  `?range=today|7d|30d` (7d when absent) and the switch navigates (`queryState(dashboardQuery, { shallow: false })`),
  so the load runs again and Back and Forward restore it. The confirmation queue uses the orders section's
  `NextStatusButton` with `onUpdated={invalidateAll}`.
- `#lib/admin/dashboard/format.ts` holds legacy's formatters and labels. Each names its locale and time zone, so the
  Worker in UTC and a browser anywhere render the same text. Bucket keys come from the server on Cairo's clock and are
  read back as UTC. The load passes `now`, so order ages match between server and browser.
- The panels are in `src/lib/components/admin/dashboard`. Charts are plain markup: `bars.svelte` draws bars as divs,
  and the chart's bars are buttons with a tooltip each.
- `/admin/inventory` keeps typed stock in a `SvelteMap` by item id, so a search or the next page keeps edits to rows
  still loaded. Empty is `null` at the input (Svelte's number binding clears a half-typed "-" when it reads back
  `undefined`). A save validates every loaded row with `updateManyInventoryItemsInputSchema` and sends only the rows
  whose quantity changed.

## Product list and categories

`/products` and `/categories/[slug]` (and their `/ar` twins) share `src/lib/components/listing` and `src/lib/listing`.

- `#lib/listing/filters.ts` holds the URL params, read the same way by the load and the controls. Names and formats are
  legacy's nuqs ones: `title`, `categories`, `brands` (comma list), `minPrice`, `maxPrice`, `sortBy` on the store;
  `brands`, the prices and one param per attribute on a category, `multi.<slug>` (list), `select.<slug>` or
  `bool.<slug>`. `toProductsPageInput` and `toCategoryProductsInput` turn them into the procedure inputs. The category
  page has no sort, and its price filters only once `maxPrice` is set, as in legacy.
- `#lib/listing/listing.server.ts` loads pages, filter options and chips through `cached()` with legacy's tags. The load
  renders the first page for the URL asked, filters included, so a filtered URL is the same HTML for every visitor.
  JSON-LD always lists the unfiltered first page.
- Every filter change is a navigation (`queryState(schema, { shallow: false, replace: true })`): the load reruns and the
  history entry is replaced, as nuqs did. `queryState` keeps commas literal and a changed param in its place.
- More products load on scroll: `product-list.svelte` watches the `LoadMore` sentinel and imports `#lib/trpc.ts` on the
  first page turn, so the first load ships no tRPC client.
- The phone filters drawer loads on the first press. It keeps a history entry (`closeOnBack("filters")`), and filter
  changes made in it replace that entry, so Back closes it with the filters kept.
- The sort control renders the select trigger as a plain button. The Bits Select behind it (about 30 KB with
  floating-ui) loads on hover or focus and mounts open on the first press, in `products-sort-select.svelte`.
- An unknown category is a 404. A category outside the sitemap gets `robots: noindex, follow`. The SEO copy under a
  sitemap category comes from `CATEGORY_SEO_COPY` in `#lib/listing/category-seo.server.ts`, resolved to strings in the
  load; its FAQ is native `<details name="category-faq">`.

## Admin categories, attributes and settings

- `/admin/categories` keeps the category tree on the left and the selected category's details, attributes and products
  on the right. Categories store no sibling order (the data layer sorts children by name), so a move sends only
  `categories.mutations.update({ id, parent_id })`. Each tree row is a drop target (`category-drop.svelte.ts`): a
  category dropped on a row becomes its sub-category, and a "Move to the root" zone shows while a category that has a
  parent is dragged. A drop inside itself or its own sub-categories is refused with a toast. With the keyboard: Space
  picks a category up, Up and Down choose where it goes, Space drops it and Escape cancels.
- A category's products reorder with `Sortable` (`products.mutations.reorderCategory`). A product dragged onto a tree
  row, or sent there with "Move to" on its card, changes category
  (`products.mutations.editDeep({ id, data: { categoryId } })`). Moves show at once and are undone if the save fails.
- One `category-drawer.svelte` serves add, add-under and edit, and one `ConfirmDialog` serves delete. The parent
  picker in `category-form.svelte` is a select over the flattened tree.
- `/admin/attributes` renders a server-sent spinner and loads `attributes-canvas.svelte` (Svelte Flow and its CSS)
  with `{#await import()}` after hydration. Node and edge ids follow legacy (`attribute-<id>`,
  `category-<slug>-<id>`); `recordId()` reads the number at the end. Handle adds a drawn line before `onconnect`
  runs, and `ondelete` hears every removal, from an edge's button or Backspace. Nodes reach the page's single edit
  and delete dialogs through `getAttributeActions()`.
- `/admin/settings` saves the whole form with `settings.mutations.update`. The WhatsApp template editor is Tiptap,
  imported when the page mounts, with `{{key}}` placeholders as atom chips; its preview is `renderOrderMessage` from
  `#lib/order-message.ts` on the sample values. Each payment method has in-stock, mixed and backorder-only templates.
  The review message uses the same editor. A partly backordered line counts as mixed. `{{subtotal}}` excludes shipping
  and `{{total}}` includes it. Run `bun src/lib/orders/order-edits-check.ts` for address and template checks.

## Admin products

`/admin/products` (list, filters, pins, summary drawer), `/admin/products/new`, `/admin/products/[productId]` and
`/admin/products/[productId]/variants/[variantId]`. The rules the legacy React form ran live in `src/lib/admin/products`,
free of Svelte where they can be, so a script can replay a save.

- `product-form.ts`: `productFormSchema`, `newProductValues()`, `productFormValues(product)` (the edit defaults),
  `buildVariants(options, previous)` (the variant matrix, which keeps a surviving combination's id, price, stock and
  thumbnail) and `editProductInput(...)`, the `editDeep` input with only the changed fields.
- `dirty.ts`: react-hook-form's dirty rule over the form's registered paths. A path is dirty while its value is not
  deep-equal to the default: descriptions and arrays whole, SEO fields and stock one by one. An edit that opens with a
  rebuilt variant matrix in a new order is dirty at once, as it was in legacy.
- `zod-form.svelte.ts`: `ZodForm`, the product and variant forms' state. No errors show until the first submit or a
  `trigger(path)`. These forms don't use superforms, because the payload has to match legacy's exactly.
- Price fields hold the input's text once typed and are coerced by the schema, as in legacy: a cleared price is `""`,
  which becomes 0.
- `featureTags` are up to five `{ en, ar }` labels of 40 characters on a product, shown at the foot of its card. An
  empty `ar` shows the English. They say nothing about availability.
- New-product drafts use `Drafts` under `gear-verse-product-drafts`, autosaved 1.5 s after a change once the title,
  summary, media, options or feature tags have content. The page opens empty, and the Drafts menu restores a draft.
- Product SEO has an English and an Arabic page title and meta description (`seo.pageTitle`, `seo.metaDescription`,
  `seo.pageTitleAr`, `seo.metaDescriptionAr`) and one URL handler for both languages. Each locale's product page reads
  its own pair, and an empty field falls back to that locale's automatic title or description, with no fallback to
  the other language.
- `#lib/components/admin/inputs` holds `brands-combobox`, `categories-combobox`, `attributes-combobox` (bind `value`) and
  `price-input`.
