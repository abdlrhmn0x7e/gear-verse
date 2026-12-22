<script lang="ts">
  import ArrowRightIcon from "~icons/lucide/arrow-right";
  import ShoppingBagPlusIcon from "~icons/tabler/shopping-bag-plus";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import { m } from "#lib/paraglide/messages.js";
  import {
    createAddToCart,
    createCartQuery,
    createRemoveFromCart,
    findCartLine,
  } from "#lib/products/cart.ts";
  import { getProductSelection } from "#lib/products/selection.svelte.ts";
  import { customerErrorMessage } from "#lib/utils/customer-error-message.ts";
  import { canAddUnit } from "#lib/utils/cart-stock.ts";
  import QuantityStepper from "./quantity-stepper.svelte";

  let {
    productId,
    productTitle,
    disabled,
  }: {
    productId: number;
    productTitle: string;
    /** set when the selected item can't be bought, so the cart is never offered for it */
    disabled: boolean;
  } = $props();

  const selection = getProductSelection();
  const onError = (error: Error) =>
    toast.error(customerErrorMessage(error, m.products_purchase_cartError()));
  const cart = createCartQuery();
  const addToCart = createAddToCart({ onError });
  const removeFromCart = createRemoveFromCart({ onError });

  const item = $derived({
    productId,
    productVariantId: selection.variant?.id ?? null,
  });
  const line = $derived(
    findCartLine(cart.data, productId, selection.variant?.id),
  );

  // the drawer lives in the layout and opens from the URL; loaded on click, so the page doesn't ship the router for it
  async function openCart() {
    const { setCartOpen } = await import("#lib/cart-drawer.ts");
    await setCartOpen(true);
  }
</script>

{#if line}
  <div class="flex gap-3">
    <QuantityStepper
      quantity={line.quantity}
      itemLabel={productTitle}
      pending={addToCart.isPending || removeFromCart.isPending}
      canIncrement={canAddUnit(line)}
      onDecrement={() => removeFromCart.mutate(item)}
      onIncrement={() => addToCart.mutate(item)}
      class="h-12 px-1"
    />
    <Button
      variant="outline"
      size="xl"
      class="flex-1"
      aria-haspopup="dialog"
      onclick={openCart}
    >
      {m.products_purchase_viewCart()}
      <ArrowRightIcon data-icon="inline-end" class="rtl:-scale-x-100" />
    </Button>
  </div>
{:else}
  <Button
    variant="outline"
    size="xl"
    class="w-full"
    onclick={() => addToCart.mutate(item)}
    disabled={addToCart.isPending || disabled}
  >
    <ShoppingBagPlusIcon data-icon="inline-start" />
    {m.products_purchase_addToCart()}
  </Button>
{/if}
