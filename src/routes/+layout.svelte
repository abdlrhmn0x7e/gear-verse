<script lang="ts">
  import "./layout.css";
  import { ModeWatcher } from "mode-watcher";
  import { BitsConfig } from "bits-ui";
  import { getLocale, getTextDirection } from "#lib/paraglide/runtime.js";
  import geistLatin from "#lib/fonts/geist-latin-wght-normal.woff2?url";
  import notoKufiArabic from "#lib/fonts/noto-kufi-arabic-arabic-wght-normal.woff2?url";
  import type { LayoutProps } from "./$types";

  let { children }: LayoutProps = $props();

  const locale = $derived(getLocale());
  const dir = $derived(getTextDirection(locale));
</script>

<svelte:head>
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

<!-- next-themes' storage key and default, so a visitor's saved choice carries over; theme-color is --background as hex -->
<ModeWatcher
  defaultMode="light"
  modeStorageKey="theme"
  themeColors={{ light: "#ffffff", dark: "#1b151b" }}
/>

<BitsConfig {dir}>
  {@render children()}
</BitsConfig>
