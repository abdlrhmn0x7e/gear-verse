<script lang="ts">
  import "./layout.css";
  import { ModeWatcher, mode } from "mode-watcher";
  import { QueryClient, QueryClientProvider } from "@tanstack/svelte-query";
  import { BitsConfig } from "bits-ui";
  import { jsonLdScript } from "#lib/seo/json-ld.ts";
  import { getLocale, getTextDirection } from "#lib/paraglide/runtime.js";
  import geistLatin from "#lib/fonts/geist-latin-wght-normal.woff2?url";
  import notoKufiArabic from "#lib/fonts/noto-kufi-arabic-arabic-wght-normal.woff2?url";
  import type { LayoutProps } from "./$types";

  // --background in layout.css as hex: white, and the dark theme's neutral-900; src/app.html repeats them
  const THEME_COLORS = { light: "#ffffff", dark: "#1b151b" } as const;

  let { children, data }: LayoutProps = $props();

  // made here, not in #lib/trpc.ts: importing that would put the tRPC client in every page's first load
  const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: 30 * 1000 } },
  });

  const locale = $derived(getLocale());
  const dir = $derived(getTextDirection(locale));

  // the browser toolbar follows the site's theme, not the phone's; src/app.html adds the tag before first paint, and it
  // is only ever touched there and here, so the server HTML has none and is the same for every visitor
  $effect(() => {
    const meta = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]',
    );
    if (meta && mode.current) meta.content = THEME_COLORS[mode.current];
  });
</script>

<svelte:head>
  <!-- eslint-disable-next-line svelte/no-at-html-tags -- escaped in jsonLdScript -->
  {@html jsonLdScript(data.siteJsonLd)}
  <link
    rel="preload"
    href={geistLatin}
    as="font"
    type="font/woff2"
    crossorigin="anonymous"
  />
  {#if locale === "ar"}
    <link
      rel="preload"
      href={notoKufiArabic}
      as="font"
      type="font/woff2"
      crossorigin="anonymous"
    />
  {/if}
</svelte:head>

<!-- next-themes' storage key and default, so a visitor's saved choice carries over -->
<ModeWatcher defaultMode="light" modeStorageKey="theme" />

<QueryClientProvider client={queryClient}>
  <BitsConfig {dir}>
    {@render children()}
  </BitsConfig>
</QueryClientProvider>
