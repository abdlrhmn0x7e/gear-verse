<script lang="ts">
  import { page } from "$app/state";
  import type { Snippet } from "svelte";
  import type { HTMLAnchorAttributes } from "svelte/elements";
  import {
    LOCALE_NAMES,
    otherLocale,
    switchLocaleHref,
  } from "#lib/i18n/navigation.ts";

  let {
    children,
    ...restProps
  }: Omit<HTMLAnchorAttributes, "href" | "children"> & {
    /** the other language's name, in that language; a menu row wraps it in its icon and chevron */
    children?: Snippet<[Snippet]>;
  } = $props();

  const target = $derived(otherLocale());
</script>

{#snippet name()}
  <bdi lang={target}>{LOCALE_NAMES[target]}</bdi>
{/snippet}

<!-- every message and <html lang dir> render for one locale, so the other language is a full page load -->
<a
  href={switchLocaleHref(new URL(page.url.href), target)}
  hreflang={target}
  data-sveltekit-reload
  {...restProps}
>
  {#if children}{@render children(name)}{:else}{@render name()}{/if}
</a>
