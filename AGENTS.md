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

## Design system

`/dev/ui` (and `/ar/dev/ui`) renders every primitive in both themes. Check a change to a primitive there.

### Primitives

- `src/lib/components/ui/<name>` holds one primitive. Its classes are the legacy React component's, unchanged where
  they can be. Most sit on Bits UI. Drawer and toast sit on `@ui-sdk/svelte`. Label, separator, aspect-ratio and
  pagination are plain elements, so they ship no library code.
- To add one, run `bunx shadcn-svelte@latest add <name> --no-deps-install`, then `git checkout package.json bun.lock`
  (the CLI rewrites dependencies). Restyle it from the legacy file of the same name and delete that file.
- Import `#lib/utils/cn.js` and `#lib/components/ui/<name>/index.js` with the extension. The type checker does not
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
