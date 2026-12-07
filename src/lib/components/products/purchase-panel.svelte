<script lang="ts">
  import { m } from "#lib/paraglide/messages.js";
  import { getProductSelection } from "#lib/products/selection.svelte.ts";
  import { canPurchase } from "#lib/products/stock.ts";
  import { cn } from "#lib/utils/cn.ts";
  import AddToCartButton from "./add-to-cart-button.svelte";
  import BuyNowButton from "./buy-now-button.svelte";
  import ProductPrice from "./product-price.svelte";
  import StockStatus from "./stock-status.svelte";

  /** Price, stock and the buy buttons, plus a bar that stands in for the buttons on phones while they're out of view. */
  let {
    productId,
    productTitle,
    price,
    strikeThroughPrice,
    showActions,
  }: {
    productId: number;
    productTitle: string;
    price: number;
    strikeThroughPrice: number | null;
    /** false in the admin preview */
    showActions: boolean;
  } = $props();

  const selection = getProductSelection();
  const purchasable = $derived(canPurchase(selection.stock));
  const disabledLabel = $derived(
    selection.stock.kind === "unselected"
      ? m.products_purchase_unavailable()
      : m.products_purchase_outOfStock(),
  );

  let actions = $state<HTMLDivElement>();
  let actionsOffScreen = $state(false);

  $effect(() => {
    if (!actions) return;
    // on a phone the buttons sit under the gallery, below the first screen, so the bar stands in for them whenever
    // they are out of view, above or below
    const observer = new IntersectionObserver(([entry]) => {
      if (entry) actionsOffScreen = !entry.isIntersecting;
    });
    observer.observe(actions);
    return () => observer.disconnect();
  });
</script>

<div class="flex flex-col gap-4">
  <ProductPrice originalPrice={price} {strikeThroughPrice} />
  <StockStatus state={selection.stock} />
</div>

{#if showActions}
  <div bind:this={actions} class="flex flex-col gap-3">
    <BuyNowButton {productId} disabled={!purchasable} {disabledLabel} />
    {#if purchasable}
      <AddToCartButton {productId} {productTitle} disabled={!purchasable} />
    {/if}
  </div>

  <!-- the page reserves room for the bar under the footer (the body's has-[[data-slot=buy-bar]] padding),
       and toasts lift over it while data-visible is set -->
  <div
    data-slot="buy-bar"
    data-visible={actionsOffScreen || undefined}
    aria-hidden={!actionsOffScreen}
    inert={!actionsOffScreen}
    class={cn(
      "fixed inset-x-0 bottom-0 z-40 border-t bg-background/90 pt-3 pr-[max(1rem,env(safe-area-inset-right))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] backdrop-blur-xl transition-[translate,opacity] duration-200 ease-out lg:hidden",
      actionsOffScreen
        ? "translate-y-0 opacity-100"
        : "pointer-events-none translate-y-full opacity-0 motion-reduce:translate-y-0",
    )}
  >
    <div class="mx-auto flex max-w-xl items-center gap-4">
      <div class="min-w-0 flex-1">
        <!-- an English title truncates at its own end, not its start, on Arabic pages -->
        <p dir="auto" class="truncate text-sm">{productTitle}</p>
        <ProductPrice originalPrice={price} {strikeThroughPrice} size="sm" />
      </div>
      <BuyNowButton
        {productId}
        disabled={!purchasable}
        {disabledLabel}
        size="lg"
        class="w-auto shrink-0"
      />
    </div>
  </div>
{/if}
