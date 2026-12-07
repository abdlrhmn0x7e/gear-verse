<script lang="ts">
  import PackageIcon from "~icons/lucide/package";
  import type { DashboardRange } from "#server/application/helpers/dashboard-range.ts";
  import { formatMoney, periodLabels } from "#lib/admin/dashboard/format.ts";
  import type { Dashboard } from "./kpi-cards.svelte";
  import Panel from "./panel.svelte";
  import PanelEmpty from "./panel-empty.svelte";

  /** The best sellers of the period by units, each with a bar for its share of the top seller. */
  let {
    range,
    products,
  }: { range: DashboardRange; products: Dashboard["topProducts"] } = $props();

  const most = $derived(products[0]?.units ?? 0);
</script>

<Panel
  title="Top products"
  description={`By units sold ${periodLabels[range]}, leaving out cancelled and refunded orders`}
  link={{ href: "/admin/products", label: "Products" }}
>
  {#if products.length === 0}
    <PanelEmpty icon={PackageIcon}>
      Nothing sold {periodLabels[range]}.
    </PanelEmpty>
  {:else}
    <ol class="flex flex-col gap-3 pt-2">
      {#each products as product (product.productId)}
        <li class="space-y-1.5">
          <div class="flex items-baseline gap-3 text-sm">
            <span class="min-w-0 flex-1 truncate" title={product.title}>
              {product.title}
            </span>
            <span class="shrink-0 text-xs text-muted-foreground tabular-nums">
              {formatMoney(product.revenue)}
            </span>
            <span class="w-14 shrink-0 text-right font-medium tabular-nums">
              {product.units} sold
            </span>
          </div>
          <div class="h-1.5 overflow-hidden rounded-full bg-accent">
            <div
              class="h-full rounded-full bg-muted-foreground"
              style:width="{most > 0 ? (product.units / most) * 100 : 0}%"
            ></div>
          </div>
        </li>
      {/each}
    </ol>
  {/if}
</Panel>
