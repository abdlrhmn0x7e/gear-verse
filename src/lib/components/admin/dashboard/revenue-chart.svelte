<script lang="ts">
  import type { DashboardRange } from "#server/application/helpers/dashboard-range.ts";
  import {
    axisLabel,
    formatMoney,
    periodLabels,
  } from "#lib/admin/dashboard/format.ts";
  import { cn } from "#lib/utils/cn.ts";
  import Bars from "./bars.svelte";
  import type { Dashboard } from "./kpi-cards.svelte";
  import Panel from "./panel.svelte";

  /** Shipped and delivered revenue per Cairo day of the range, or per hour of today. */
  let {
    range,
    revenue,
  }: { range: DashboardRange; revenue: Dashboard["revenue"] } = $props();

  const title = $derived(
    revenue.unit === "hour" ? "Revenue by hour" : "Revenue by day",
  );
  const max = $derived(
    Math.max(...revenue.buckets.map((bucket) => bucket.value), 0),
  );
  const wide = $derived(revenue.buckets.length > 7);
</script>

<Panel
  {title}
  description={`Shipped and delivered orders ${periodLabels[range]}, Cairo time`}
>
  <figure class="flex flex-1 flex-col pt-2">
    <figcaption class="sr-only">
      {title}, {formatMoney(revenue.total)} in total
    </figcaption>
    <!-- grows with the row, so a taller neighbour stretches the bars rather than leaving a gap under the axis -->
    <div class="relative min-h-44 flex-1">
      <!-- the busiest bucket's amount on a hairline across the top -->
      <div
        class="absolute inset-x-0 top-0 border-t border-dashed border-border"
      ></div>
      <span
        class="absolute top-0 right-0 -translate-y-1/2 bg-card pl-1.5 text-[0.6875rem] text-muted-foreground tabular-nums"
      >
        {max > 0 ? formatMoney(max) : ""}
      </span>
      <Bars
        interactive
        buckets={revenue.buckets}
        class={cn("absolute inset-0 pt-3", wide ? "gap-1" : "gap-3")}
      />
      {#if max === 0}
        <p
          class="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground"
        >
          No shipped or delivered orders {periodLabels[range]}.
        </p>
      {/if}
    </div>
    <div
      aria-hidden="true"
      data-axis
      class={cn(
        "mt-0 flex border-t border-border pt-1.5",
        wide ? "gap-1" : "gap-3",
      )}
    >
      {#each revenue.buckets as bucket, i (bucket.key)}
        <span
          class="min-w-0 flex-1 overflow-visible text-center text-[0.6875rem] whitespace-nowrap text-muted-foreground tabular-nums"
        >
          {axisLabel(bucket.key, i, revenue.buckets.length)}
        </span>
      {/each}
    </div>
  </figure>
</Panel>
