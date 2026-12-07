<script lang="ts">
  import { localizedCopyProps } from "#lib/arabic.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { getLocale } from "#lib/paraglide/runtime.js";
  import { cn } from "#lib/utils/cn.ts";

  /**
   * A stored description, rendered to HTML on the server by `renderDescription` in
   * `#lib/products/product-page.server.ts` with the editor's own extensions, so the storefront ships none of the
   * editor's JavaScript.
   */
  let {
    html,
    english,
    class: className,
  }: {
    /** null when the product has no description */
    html: string | null;
    /** shown in English on the Arabic site, so it reads left to right */
    english?: boolean;
    class?: string;
  } = $props();
</script>

{#if html}
  <!-- dir="auto" for copy of unknown language; on the Arabic site the read model says which it is -->
  <div
    dir="auto"
    class={cn(
      "prose max-w-[68ch] self-start prose-pink focus-visible:outline-none prose-headings:font-medium prose-headings:tracking-tight prose-strong:font-medium [&_img]:h-auto [&_img]:w-auto [&_img]:max-w-full",
      className,
    )}
    {...localizedCopyProps(getLocale(), english)}
  >
    <!-- eslint-disable-next-line svelte/no-at-html-tags -- the static renderer escapes the stored text -->
    {@html html}
  </div>
{:else}
  <p class="text-muted-foreground">{m.products_details_noDescription()}</p>
{/if}
