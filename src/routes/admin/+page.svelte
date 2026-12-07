<script lang="ts">
  import PlusIcon from "~icons/lucide/plus";
  import {
    dashboardQuery,
    firstName,
    greetingFor,
    waitingSummary,
  } from "#lib/admin/dashboard/format.ts";
  import PageLayout from "#lib/components/admin/page-layout.svelte";
  import ConfirmationQueue from "#lib/components/admin/dashboard/confirmation-queue.svelte";
  import KpiCards from "#lib/components/admin/dashboard/kpi-cards.svelte";
  import LowStockList from "#lib/components/admin/dashboard/low-stock-list.svelte";
  import NewReviews from "#lib/components/admin/dashboard/new-reviews.svelte";
  import RangeSwitch from "#lib/components/admin/dashboard/range-switch.svelte";
  import RevenueChart from "#lib/components/admin/dashboard/revenue-chart.svelte";
  import TopProducts from "#lib/components/admin/dashboard/top-products.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { queryState } from "#lib/query-state.svelte.ts";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  // the load reads the range, so a switch navigates; the panels keep their numbers until the new ones land
  const params = queryState(dashboardQuery, { shallow: false });

  const greeting = $derived(
    `${greetingFor(data.now)}${data.name ? `, ${firstName(data.name)}` : ""}. ${waitingSummary(data.pending.count)}`,
  );
</script>

{#snippet rangeSwitch()}
  <RangeSwitch
    range={params.range}
    onChange={(range) => params.set({ range })}
  />
{/snippet}

<PageLayout title="Dashboard" description={greeting} contentWidth="full">
  {#snippet actions()}
    <!-- the header row doesn't wrap: on a phone the switch moves above the panels and the buttons keep their icons,
         handing their labels to screen readers -->
    <div class="max-sm:hidden">{@render rangeSwitch()}</div>
    <!-- the orders page opens its create-order drawer for ?create=true -->
    <Button
      variant="outline"
      class="max-sm:size-9 max-sm:p-0"
      href="/admin/orders?create=true"
    >
      <PlusIcon data-icon="inline-start" />
      <span class="max-sm:sr-only">Create order</span>
    </Button>
    <Button class="max-sm:size-9 max-sm:p-0" href="/admin/products/new">
      <PlusIcon data-icon="inline-start" />
      <span class="max-sm:sr-only">Add product</span>
    </Button>
  {/snippet}

  <div class="-mt-2 sm:hidden">{@render rangeSwitch()}</div>

  <!-- Panels in a row stretch to the tallest one, so no row leaves a hole under a short card. Two columns give the
       queue a full row with stock and reviews paired under it; four columns only once the queue's half is wide enough
       for its one-line rows, where stock and reviews join it. -->
  <div class="@container flex flex-col gap-3">
    <div class="grid grid-cols-1 gap-3 @xl:grid-cols-2 @5xl:grid-cols-4">
      <KpiCards
        range={data.range}
        now={data.now}
        revenue={data.revenue}
        orders={data.orders}
        pending={data.pending}
        lowStock={data.lowStock}
      />
    </div>

    <div class="grid grid-cols-1 gap-3 @3xl:grid-cols-2 @7xl:grid-cols-4">
      <ConfirmationQueue
        pending={data.pending}
        now={data.now}
        class="@3xl:col-span-2"
      />
      <LowStockList lowStock={data.lowStock} />
      <NewReviews range={data.range} reviews={data.reviews} />
    </div>

    <div class="grid grid-cols-1 gap-3 @3xl:grid-cols-2">
      <RevenueChart range={data.range} revenue={data.revenue} />
      <TopProducts range={data.range} products={data.topProducts} />
    </div>
  </div>
</PageLayout>
