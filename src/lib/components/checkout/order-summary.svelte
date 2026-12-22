<script lang="ts">
  import { ParaglideMessage } from "@inlang/paraglide-js-svelte";
  import CartStockNotice from "#lib/components/cart/cart-stock-notice.svelte";
  import Heading from "#lib/components/heading.svelte";
  import ImageWithFallback from "#lib/components/image-with-fallback.svelte";
  import type { OrderPaymentMethod } from "#lib/orders/status.ts";
  import type { Cart } from "#lib/products/cart.ts";
  import { AspectRatio } from "#lib/components/ui/aspect-ratio/index.ts";
  import * as Card from "#lib/components/ui/card/index.ts";
  import { Separator } from "#lib/components/ui/separator/index.ts";
  import { m } from "#lib/paraglide/messages.js";
  import type { AddressGovernoratesEnum } from "#lib/schemas/entities/address.ts";
  import { formatCurrency } from "#lib/utils/format-currency.ts";
  import { getStockIssue } from "#lib/utils/cart-stock.ts";
  import OrderTotals from "./order-totals.svelte";

  let {
    cart,
    subtotal,
    governorate,
    paymentMethod,
    isMobile = false,
  }: {
    cart: Cart;
    subtotal: number;
    paymentMethod: OrderPaymentMethod;
    governorate: AddressGovernoratesEnum | null;
    /** the stacked list under the form, below xl */
    isMobile?: boolean;
  } = $props();

  const items = $derived(cart.items);
  const deliveryNote = $derived(
    items.some((item) => item.comingSoon)
      ? m.checkout_incomingDelivery()
      : items.some((item) => getStockIssue(item) === "backorder")
        ? m.checkout_deliveryAfterDispatch()
        : m.orders_totals_estimate(),
  );
  const cols = $derived(
    items.length > 1 ? (items.length % 2 === 0 ? 2 : 3) : 1,
  );
</script>

{#snippet lineText(item: Cart["items"][number])}
  <p>
    <ParaglideMessage
      message={m.checkout_lineItem}
      inputs={{ quantity: item.quantity }}
    >
      {#snippet title()}<bdi>{item.title}</bdi>{/snippet}
    </ParaglideMessage>
  </p>
  <p class="text-sm text-muted-foreground">
    {#if item.values}
      - <bdi>{item.values.join(", ")}</bdi>
    {/if}
  </p>
  <CartStockNotice {item} class="mt-1" />
{/snippet}

{#snippet empty()}
  {#if items.length === 0}
    <p class="text-muted-foreground">{m.checkout_cartEmpty()}</p>
  {/if}
{/snippet}

{#if isMobile}
  <div class="space-y-3">
    <Heading level={4}>{m.checkout_orderSummary()}</Heading>
    {@render empty()}

    {#if items.length}
      <OrderTotals {subtotal} {governorate} {paymentMethod} {deliveryNote} />
      <Separator />
    {/if}

    {#each items as item, index (`item-${item.id}-${index}`)}
      <div class="flex gap-3">
        <div
          class="image-well size-24 shrink-0 overflow-hidden rounded-xl outline-1 -outline-offset-1 outline-image-outline"
        >
          <ImageWithFallback
            src={item.thumbnailUrl}
            alt={item.title}
            class="size-full rounded-none border-none"
            width={256}
            height={256}
          />
        </div>

        <div class="flex flex-1 flex-col justify-between">
          <div>{@render lineText(item)}</div>
          <p class="text-end text-lg font-medium">
            {formatCurrency(item.price * item.quantity)}
          </p>
        </div>
      </div>
    {/each}
  </div>
{:else}
  <Card.Root class="h-fit space-y-3">
    <Card.Header>
      <Card.Title class="text-xl">{m.checkout_orderSummary()}</Card.Title>
    </Card.Header>

    <Card.Content class="space-y-8">
      {@render empty()}
      <div
        class="grid gap-2 empty:hidden"
        style="grid-template-columns: repeat({cols}, 1fr)"
      >
        {#each items as item, index (`item-${item.id}-${index}`)}
          <div
            class="image-well overflow-hidden rounded-lg outline-1 -outline-offset-1 outline-image-outline"
          >
            <AspectRatio ratio={16 / 10}>
              <ImageWithFallback
                src={item.thumbnailUrl}
                alt={item.title}
                class="size-full shrink-0 rounded-none border-none"
                width={512}
                height={512}
              />
            </AspectRatio>
          </div>
        {/each}
      </div>

      <div class="space-y-4 empty:hidden">
        {#each items as item, index (`item-${item.id}-${index}`)}
          <div
            class="flex items-start justify-between gap-3 text-lg font-medium"
          >
            <div>{@render lineText(item)}</div>
            <p class="text-lg font-medium">
              {formatCurrency(item.price * item.quantity)}
            </p>
          </div>
        {/each}
      </div>

      {#if items.length}
        <Separator />
        <OrderTotals {subtotal} {governorate} {paymentMethod} {deliveryNote} />
      {/if}
    </Card.Content>
  </Card.Root>
{/if}
