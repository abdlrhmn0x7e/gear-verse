<script lang="ts" module>
  import type { Component } from "svelte";
  import type { SVGAttributes } from "svelte/elements";
  import CalendarClockIcon from "~icons/lucide/calendar-clock";
  import CircleAlertIcon from "~icons/lucide/circle-alert";
  import CircleCheckIcon from "~icons/lucide/circle-check";
  import CircleXIcon from "~icons/lucide/circle-x";
  import ClockIcon from "~icons/lucide/clock";
  import { m } from "#lib/paraglide/messages.js";
  import type { StockState } from "#lib/products/stock.ts";

  const STOCK_COPY = {
    "in-stock": {
      icon: CircleCheckIcon,
      class: "text-green-700 dark:text-green-400",
      message: m.products_stock_inStock,
    },
    low: {
      icon: CircleAlertIcon,
      class: "text-amber-700 dark:text-amber-400",
      message: m.products_stock_low,
    },
    out: {
      icon: CircleXIcon,
      class: "text-destructive",
      message: m.products_stock_out,
    },
    backorder: {
      icon: ClockIcon,
      class: "text-amber-700 dark:text-amber-400",
      message: m.products_stock_backorder,
    },
    "coming-soon": {
      icon: CalendarClockIcon,
      // a badge, as on the product's card
      class: "w-fit rounded-3xl bg-brand-subtle px-3 py-1 text-brand-text",
      message: m.products_stock_comingSoon,
    },
    unselected: {
      icon: CircleXIcon,
      class: "text-muted-foreground",
      message: m.products_stock_unselected,
    },
  } satisfies Record<
    StockState["kind"],
    {
      icon: Component<SVGAttributes<SVGSVGElement>>;
      class: string;
      message: (inputs: { count: number }) => string;
    }
  >;
</script>

<script lang="ts">
  import { cn } from "#lib/utils/cn.ts";
  import { BACKORDER_LEAD_DAYS } from "#lib/utils/cart-stock.ts";

  let { state }: { state: StockState } = $props();

  const copy = $derived(STOCK_COPY[state.kind]);
</script>

<div role="status" class="flex flex-col gap-1">
  <p class={cn("flex items-center gap-2 text-sm font-medium", copy.class)}>
    <copy.icon class="size-4" stroke-width="2" />
    {copy.message({ count: "count" in state ? state.count : 0 })}
  </p>
  {#if state.kind === "coming-soon"}
    <p class="text-sm text-pretty text-muted-foreground">
      {m.products_stock_comingSoonNote()}
    </p>
  {:else if state.kind === "backorder"}
    <p class="text-sm text-pretty text-muted-foreground">
      {m.products_stock_backorderNote({ days: BACKORDER_LEAD_DAYS })}
    </p>
  {/if}
</div>
