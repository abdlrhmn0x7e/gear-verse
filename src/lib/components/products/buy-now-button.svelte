<script lang="ts">
  import LockIcon from "~icons/lucide/lock";
  import ZapIcon from "~icons/lucide/zap";
  import Spinner from "#lib/components/spinner.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import { localizeHref } from "#lib/i18n/navigation.ts";
  import { m } from "#lib/paraglide/messages.js";
  import {
    createAddToCart,
    createCartQuery,
    findCartLine,
  } from "#lib/products/cart.ts";
  import { getProductSelection } from "#lib/products/selection.svelte.ts";
  import { cn } from "#lib/utils/cn.ts";
  import { customerErrorMessage } from "#lib/utils/customer-error-message.ts";

  let {
    productId,
    disabled,
    disabledLabel,
    size = "xl",
    class: className,
  }: {
    productId: number;
    disabled: boolean;
    /** what the button says when the selected item can't be bought */
    disabledLabel: string;
    size?: "xl" | "lg";
    class?: string;
  } = $props();

  const selection = getProductSelection();
  const cart = createCartQuery();
  const addItem = createAddToCart({
    onSuccess: async () => {
      const { goto } = await import("$app/navigation");
      await goto(localizeHref("/checkout"));
    },
    onError: (error) =>
      toast.error(
        customerErrorMessage(error, m.products_purchase_checkoutError()),
      ),
  });
</script>

<!-- checkout refuses a coming soon line left in the cart, so it gets no link there -->
{#if !disabled && findCartLine(cart.data, productId, selection.variant?.id)}
  <Button
    {size}
    class={cn("w-full", className)}
    href={localizeHref("/checkout")}
  >
    <LockIcon data-icon="inline-start" />
    {m.products_purchase_checkOut()}
  </Button>
{:else}
  <Button
    {size}
    class={cn("w-full", className)}
    onclick={() =>
      addItem.mutate({
        productId,
        productVariantId: selection.variant?.id ?? null,
      })}
    disabled={addItem.isPending || disabled}
  >
    {#if addItem.isPending}
      <Spinner data-icon="inline-start" />
    {:else if !disabled}
      <ZapIcon data-icon="inline-start" />
    {/if}
    {disabled
      ? disabledLabel
      : selection.stock.kind === "coming-soon"
        ? m.products_purchase_reserveNow()
        : m.products_purchase_buyNow()}
  </Button>
{/if}
