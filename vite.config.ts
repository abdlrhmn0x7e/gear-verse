import { paraglideVitePlugin } from "@inlang/paraglide-js";
import adapter from "@sveltejs/adapter-cloudflare";
import { sveltekit } from "@sveltejs/kit/vite";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";
import Icons from "unplugin-icons/vite";
import { defineConfig, type Plugin } from "vite";

/**
 * The map's web worker runs in the browser only. The server build's copy would be uploaded as a Worker module, and
 * Wrangler rejects it because its source map comment points at a file that isn't there.
 */
const dropServerMapWorker: Plugin = {
  name: "drop-server-map-worker",
  generateBundle(_, bundle) {
    if (this.environment.name !== "ssr") return;
    for (const name in bundle)
      if (name.includes("maplibre-gl-worker")) delete bundle[name];
  },
};

/**
 * Compiles an Iconify icon into a Svelte component that renders a plain <svg>, so icons ship no runtime and only the
 * glyphs that are imported. Iconify sets stroke-width on every path; it is hoisted to the <svg> so a call site can
 * change it with stroke-width="1.5", as the React icons' strokeWidth prop did. 24px by default like lucide-react and
 * Hugeicons; a size-* class overrides it.
 */
function svgComponent(svg: string) {
  const stroke = svg.match(/ stroke-width="([\d.]+)"/)?.[1];
  if (stroke)
    svg = svg
      .replaceAll(/ stroke-width="[\d.]+"/g, "")
      .replace("<svg ", `<svg stroke-width="${stroke}" `);
  svg = svg
    .replace(/ width="[^"]*"/, ' width="24"')
    .replace(/ height="[^"]*"/, ' height="24"');
  const open = svg.indexOf(">");
  return `<script>const{...p}=$props()</script>${svg.slice(0, open)} aria-hidden="true" {...p}>${svg.slice(open + 1)}`;
}

export default defineConfig(({ command }) => ({
  // dev runs the server in Node with workerd's resolve conditions, and postgres's workerd build needs
  // cloudflare:sockets, which only workerd has
  resolve:
    command === "serve"
      ? {
          alias: [
            {
              find: /^postgres$/,
              replacement: fileURLToPath(
                new URL("node_modules/postgres/src/index.js", import.meta.url),
              ),
            },
          ],
        }
      : undefined,
  plugins: [
    tailwindcss(),
    Icons({ compiler: { compiler: svgComponent, extension: "svelte" } }),
    sveltekit({
      compilerOptions: {
        // runes mode everywhere except libraries; removable in Svelte 6
        runes: ({ filename }) =>
          filename.split(/[/\\]/).includes("node_modules") ? undefined : true,
      },
      adapter: adapter(),
      // SvelteKit's cross-site form check is off here and runs in src/hooks.server.ts (handleCrossSiteForms), which
      // can exempt the OAuth endpoints that other servers post forms to. The built-in check has no exemptions.
      csrf: { trustedOrigins: ["*"] },
    }),
    paraglideVitePlugin({
      project: "./project.inlang",
      outdir: "./src/lib/paraglide",
      emitTsDeclarations: true,
      // the URL alone picks the locale ("/" is English, "/ar" is Arabic), so one URL always renders one page and can be cached
      strategy: ["url", "baseLocale"],
      // "/ar", not "/ar/", as the Next.js app linked and canonicalized it
      trailingSlash: "never",
    }),
    dropServerMapWorker,
  ],
}));
