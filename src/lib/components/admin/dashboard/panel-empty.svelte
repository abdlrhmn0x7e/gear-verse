<script lang="ts">
  import type { Component, Snippet } from "svelte";

  /** A quiet line in place of a panel's rows when there is nothing to show. */
  let { icon: Icon, children }: { icon?: Component; children: Snippet } =
    $props();
</script>

<div
  class="flex flex-1 flex-col items-center justify-center gap-2 py-8 text-center text-sm text-balance text-muted-foreground [&_svg]:size-5"
>
  {#if Icon}<Icon />{/if}
  <p>{@render children()}</p>
</div>
