import { paraglideVitePlugin } from "@inlang/paraglide-js";
import adapter from "@sveltejs/adapter-cloudflare";
import { sveltekit } from "@sveltejs/kit/vite";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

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
    sveltekit({
      compilerOptions: {
        // runes mode everywhere except libraries; removable in Svelte 6
        runes: ({ filename }) =>
          filename.split(/[/\\]/).includes("node_modules") ? undefined : true,
      },
      adapter: adapter(),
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
  ],
}));
