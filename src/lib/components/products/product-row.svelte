<script lang="ts">
  import { cn } from "#lib/utils/cn.ts";
  import type { Snippet } from "svelte";

  /**
   * A horizontal snap row on phones so the next card peeks, a grid from tablets up (pass the md:grid-cols-* in class).
   * Paint containment keeps the off-screen cards from widening the mobile layout viewport.
   */
  let { class: className, children }: { class?: string; children: Snippet } =
    $props();
</script>

<ul
  class={cn(
    "-mx-6 -my-2 no-scrollbar flex snap-x snap-mandatory scroll-px-6 gap-4 overflow-x-auto px-6 py-2 [contain:paint] md:m-0 md:grid md:gap-6 md:overflow-visible md:p-0 md:[contain:none]",
    className,
  )}
>
  {@render children()}
</ul>
