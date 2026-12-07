<script lang="ts">
  import * as Tooltip from "#lib/components/ui/tooltip/index.ts";
  import { bucketLabel, formatMoney } from "#lib/admin/dashboard/format.ts";
  import { cn } from "#lib/utils/cn.ts";

  export type Bucket = { key: string; value: number };

  /**
   * One bar per bucket, as tall as its share of the busiest bucket. Empty buckets keep a hairline so the run of days
   * still reads as a timeline. `interactive` lets each bar be hovered and focused for its bucket and amount.
   */
  let {
    buckets,
    class: className,
    interactive = false,
  }: { buckets: Bucket[]; class?: string; interactive?: boolean } = $props();

  const max = $derived(Math.max(...buckets.map((bucket) => bucket.value), 0));
</script>

{#snippet bar(bucket: Bucket, props: Record<string, unknown> = {})}
  <!-- a hoverable bar is a button, so it takes focus and names its bucket to a screen reader -->
  <svelte:element
    this={interactive ? "button" : "div"}
    {...props}
    type={interactive ? "button" : undefined}
    class={cn(
      "flex h-full min-w-0 flex-1 items-end",
      interactive && "group/bar cursor-default outline-none",
    )}
    aria-label={interactive
      ? `${bucketLabel(bucket.key)}: ${formatMoney(bucket.value)}`
      : undefined}
  >
    <div
      class={cn(
        "w-full rounded-t-[3px]",
        bucket.value > 0 ? "bg-chart-bar" : "h-px rounded-none bg-border",
        interactive &&
          bucket.value > 0 &&
          "group-hover/bar:bg-chart-bar-hover group-focus-visible/bar:bg-chart-bar-hover",
        interactive &&
          "group-focus-visible/bar:outline-2 group-focus-visible/bar:outline-offset-2 group-focus-visible/bar:outline-focus",
      )}
      style:height={bucket.value > 0
        ? `max(${(bucket.value / max) * 100}%, 2px)`
        : undefined}
    ></div>
  </svelte:element>
{/snippet}

<div class={cn("flex items-end", className)}>
  {#each buckets as bucket (bucket.key)}
    {#if interactive}
      <Tooltip.Root>
        <Tooltip.Trigger>
          {#snippet child({ props })}{@render bar(bucket, props)}{/snippet}
        </Tooltip.Trigger>
        <Tooltip.Content side="top" sideOffset={6}>
          <span class="text-background/70">{bucketLabel(bucket.key)}</span>
          <span class="font-medium tabular-nums">
            {formatMoney(bucket.value)}
          </span>
        </Tooltip.Content>
      </Tooltip.Root>
    {:else}
      {@render bar(bucket)}
    {/if}
  {/each}
</div>
