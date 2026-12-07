<script lang="ts">
  import type { DashboardRange } from "#server/application/helpers/dashboard-range.ts";
  import { rangeLabels, ranges } from "#lib/admin/dashboard/format.ts";
  import * as Tabs from "#lib/components/ui/tabs/index.ts";

  /** Today / 7 days / 30 days for every period-bound panel. */
  let {
    range,
    onChange,
  }: { range: DashboardRange; onChange: (range: DashboardRange) => void } =
    $props();
</script>

<Tabs.Root
  value={range}
  onValueChange={(value) => onChange(value as DashboardRange)}
>
  <Tabs.List aria-label="Period">
    {#each ranges as value (value)}
      <Tabs.Trigger {value}>{rangeLabels[value]}</Tabs.Trigger>
    {/each}
  </Tabs.List>
</Tabs.Root>
