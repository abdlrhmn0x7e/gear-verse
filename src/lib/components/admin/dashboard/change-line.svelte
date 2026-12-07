<script lang="ts">
  import type { PeriodChange } from "#server/application/helpers/dashboard-range.ts";
  import { cn } from "#lib/utils/cn.ts";

  /** "▲ 12% vs the previous 7 days", in green going up and red going down. */
  let {
    change,
    previousLabel,
  }: { change: PeriodChange; previousLabel: string } = $props();

  const up = $derived(change.direction === "up");
</script>

{#if change.direction === "flat"}
  <p>No change from {previousLabel}</p>
{:else}
  <p>
    <span
      class={cn(
        "font-medium tabular-nums",
        up ? "text-success-foreground" : "text-destructive",
      )}
    >
      <span aria-hidden="true">{up ? "▲" : "▼"} </span>
      <span class="sr-only">{up ? "Up" : "Down"} </span>
      {change.percent === null ? "from 0" : `${change.percent}%`}
    </span>
    vs {previousLabel}
  </p>
{/if}
