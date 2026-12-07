<script lang="ts" module>
  import type { RouterOutput } from "#lib/trpc.ts";

  export type Dashboard = RouterOutput["admin"]["dashboard"]["queries"];
</script>

<script lang="ts">
  import type { DashboardRange } from "#server/application/helpers/dashboard-range.ts";
  import {
    formatAge,
    formatCount,
    formatMoney,
    isOverdue,
    periodLabels,
    previousPeriodLabels,
  } from "#lib/admin/dashboard/format.ts";
  import { cn } from "#lib/utils/cn.ts";
  import Bars from "./bars.svelte";
  import ChangeLine from "./change-line.svelte";
  import KpiCard from "./kpi-card.svelte";

  /** Revenue, orders, the confirmation backlog and low stock: the four numbers read first. */
  let {
    range,
    now,
    revenue,
    orders,
    pending,
    lowStock,
  }: {
    range: DashboardRange;
    /** The instant the numbers were read, so the server and the browser age orders alike. */
    now: Date;
    revenue: Dashboard["revenue"];
    orders: Dashboard["orders"];
    pending: Dashboard["pending"];
    lowStock: Dashboard["lowStock"];
  } = $props();

  const overdue = $derived(
    pending.oldestCreatedAt ? isOverdue(pending.oldestCreatedAt, now) : false,
  );
</script>

<KpiCard
  label={revenue.estimated ? "Revenue (estimated)" : "Revenue"}
  value={formatMoney(revenue.total)}
  link={{ href: "/admin/orders?status=DELIVERED", label: "Delivered orders" }}
>
  {#snippet definition()}
    <span class="block">
      The value of every Shipped and Delivered order placed {periodLabels[
        range
      ]} (Cairo time): quantity × the price each line sold at. Pending, cancelled
      and refunded orders don't count.
    </span>
    {#if revenue.estimated}
      <span class="mt-1.5 block">
        Some of these lines are older than saved prices, so they count at today's
        price and the total is an estimate.
      </span>
    {/if}
  {/snippet}
  {#snippet aside()}
    <Bars
      buckets={revenue.buckets}
      class={cn(
        "mb-1.5 h-8 shrink-0",
        revenue.buckets.length > 7 ? "w-28 gap-px" : "w-20 gap-0.5",
      )}
    />
  {/snippet}
  <ChangeLine
    change={revenue.change}
    previousLabel={previousPeriodLabels[range]}
  />
</KpiCard>

<KpiCard
  label="Orders"
  value={formatCount(orders.count)}
  link={{ href: "/admin/orders", label: "View orders" }}
>
  {#snippet definition()}
    Orders placed {periodLabels[range]} (Cairo time) in any status but Cancelled.
    The average is their total value over their number.
  {/snippet}
  <p>
    Avg. order
    <span class="text-foreground tabular-nums">
      {formatMoney(orders.averageOrderValue)}
    </span>
  </p>
  <ChangeLine
    change={orders.change}
    previousLabel={previousPeriodLabels[range]}
  />
</KpiCard>

<KpiCard
  label="Awaiting confirmation"
  value={formatCount(pending.count)}
  tone={overdue ? "warning" : "default"}
  link={{ href: "/admin/orders?status=PENDING", label: "Pending orders" }}
>
  {#snippet definition()}
    Every Pending or Contacted order, however old. Each needs a call or WhatsApp
    to confirm it and collect the prepaid shipping fee before it ships. Turns
    amber once the oldest has waited more than 24 hours.
  {/snippet}
  {#if pending.oldestCreatedAt}
    <p class={cn(overdue && "font-medium text-warning-foreground")}>
      Oldest {formatAge(pending.oldestCreatedAt, now)}
    </p>
  {:else}
    <p>Nothing waiting</p>
  {/if}
</KpiCard>

<KpiCard
  label="Low stock"
  value={formatCount(lowStock.count)}
  link={{ href: "/admin/inventory", label: "Inventory" }}
>
  {#snippet definition()}
    Stock rows (a product without variants, or a single variant) with {lowStock.threshold}
    or fewer units left, for published products that aren't archived. The threshold
    is a store setting.
  {/snippet}
  <p>
    <span class={cn(lowStock.outOfStock > 0 && "text-foreground")}>
      {lowStock.outOfStock} out of stock
    </span>
    · threshold ≤ {lowStock.threshold}
  </p>
</KpiCard>
