<script lang="ts">
  import { Badge } from "#lib/components/ui/badge/index.ts";
  import { m } from "#lib/paraglide/messages.js";
  import {
    getProductSelection,
    hasProductSelection,
  } from "#lib/products/selection.svelte.ts";
  import { getDiscountPercentage } from "#lib/products/stock.ts";
  import { cn } from "#lib/utils/cn.ts";
  import { formatCurrency } from "#lib/utils/format-currency.ts";

  /** The price, the selected variant's own when it has one, with the old price and the saving when discounted. */
  let {
    originalPrice,
    strikeThroughPrice,
    size = "lg",
  }: {
    originalPrice: number;
    strikeThroughPrice?: number | null;
    size?: "lg" | "sm";
  } = $props();

  const selection = hasProductSelection() ? getProductSelection() : null;
  const price = $derived(selection?.variant?.overridePrice ?? originalPrice);
  // only show the old price when it is actually a discount on the shown price
  const discount = $derived(getDiscountPercentage(price, strikeThroughPrice));
</script>

<p class="flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
  <span
    class={cn(
      "font-medium",
      size === "lg" ? "text-3xl tracking-tight" : "text-base",
    )}
  >
    {formatCurrency(price)}
  </span>
  {#if discount > 0 && strikeThroughPrice}
    <s
      class={cn("text-muted-foreground", size === "lg" ? "text-lg" : "text-sm")}
    >
      <span class="sr-only">{m.products_card_was()} </span>
      {formatCurrency(strikeThroughPrice)}
    </s>
    {#if size === "lg"}
      <Badge variant="brand">{m.products_card_save({ discount })}</Badge>
    {/if}
  {/if}
</p>
