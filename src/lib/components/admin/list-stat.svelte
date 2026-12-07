<script lang="ts">
  import type { Snippet } from "svelte";

  /** One stats bar cell: a figure and what it counts, or anything else (an action) as children. */
  let {
    value,
    label,
    children,
  }: { value?: string | number; label?: string; children?: Snippet } = $props();
</script>

<div
  class="flex h-9 min-w-0 items-center gap-1.5 bg-background px-3 text-xs text-muted-foreground"
>
  {#if value !== undefined}
    <span class="text-foreground tabular-nums">{value}</span>
  {/if}
  {#if label}<span class="truncate">{label}</span>{/if}
  {@render children?.()}
</div>
