<script lang="ts">
  import { ParaglideMessage } from "@inlang/paraglide-js-svelte";
  import { createMutation, createQuery } from "@tanstack/svelte-query";
  import ClockIcon from "~icons/lucide/clock";
  import LockIcon from "~icons/lucide/lock";
  import { cartQuery } from "#lib/components/cart/cart-query.ts";
  import CheckoutForm from "#lib/components/checkout/checkout-form.svelte";
  import OrderSummary from "#lib/components/checkout/order-summary.svelte";
  import MaxWidthWrapper from "#lib/components/max-width-wrapper.svelte";
  import Spinner from "#lib/components/spinner.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as Item from "#lib/components/ui/item/index.ts";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import { localizeHref } from "#lib/i18n/navigation.ts";
  import type { OrderPaymentMethod } from "#lib/orders/status.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { getLocale } from "#lib/paraglide/runtime.js";
  import type { CompleteCheckoutInput } from "#lib/schemas/contracts/public/checkout.ts";
  import type { AddressGovernoratesEnum } from "#lib/schemas/entities/address.ts";
  import { trpc } from "#lib/trpc.ts";
  import {
    BACKORDER_LEAD_DAYS,
    blocksCheckout,
    getStockIssue,
  } from "#lib/utils/cart-stock.ts";
  import { cn } from "#lib/utils/cn.ts";
  import { customerErrorMessage } from "#lib/utils/customer-error-message.ts";
  import { whatsAppLink } from "#lib/whatsapp.ts";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  // the cart the server loaded, kept in step with the cart drawer and the stock notices' fixes
  const cartResult = createQuery(() => ({
    ...cartQuery,
    initialData: data.cart,
  }));
  const cart = $derived(cartResult.data ?? data.cart);
  const hasCartItems = $derived(cart.items.length > 0);
  /** a line asks for more than is left; the order would be rejected, so it can't be placed until the line is fixed */
  const hasStockIssues = $derived(cart.items.some(blocksCheckout));
  /** lines short on stock whose product takes backorders; they get sourced, so the customer is told about the wait */
  const backorderTitles = $derived(
    cart.items
      .filter((item) => getStockIssue(item) === "backorder")
      .map((item) => item.title),
  );

  const subtotal = $derived(
    cart.items.reduce((acc, item) => acc + item.price * item.quantity, 0),
  );

  // The order summary follows the address and payment method selected in the form.
  let paymentMethod = $state<OrderPaymentMethod>("COD");
  // the form opens on the first saved address, so the server already renders its fee
  // svelte-ignore state_referenced_locally
  let governorate = $state<AddressGovernoratesEnum | null>(
    data.addresses[0]?.governorate ?? null,
  );

  const checkout = createMutation(() => ({
    mutationFn: (input: CompleteCheckoutInput) =>
      trpc.public.checkout.mutations.complete.mutate(input),
    onSuccess: (order: { id: number }) => {
      // Google's opt-in renders once per document, including when the customer orders again in the same tab.
      window.location.replace(
        localizeHref(`/checkout/success?orderId=${order.id}`),
      );
    },
    onError: (error: Parameters<typeof customerErrorMessage>[0]) => {
      toast.error(customerErrorMessage(error, m.checkout_placeOrderError()));
    },
  }));
  const placingOrder = $derived(checkout.isPending || checkout.isSuccess);
</script>

{#snippet backorderList()}
  <!-- each product name isolated, so a Latin title keeps its place in an Arabic list -->
  {#each new Intl.ListFormat(getLocale()).formatToParts(backorderTitles) as part, index (index)}
    {#if part.type === "element"}<bdi>{part.value}</bdi>{:else}{part.value}{/if}
  {/each}
{/snippet}

<section>
  <MaxWidthWrapper
    class="grid min-h-screen grid-cols-1 gap-6 pt-28 pb-24 md:pt-36 xl:grid-cols-3 xl:pb-32"
  >
    <div class="relative flex flex-col gap-4 xl:col-span-2">
      <h1 class="text-headline-sm text-balance md:text-display-sm">
        {m.checkout_title()}
      </h1>

      <div class="flex flex-1 flex-col gap-4">
        <div
          class={cn(
            "space-y-4",
            placingOrder && "pointer-events-none opacity-50",
          )}
        >
          <CheckoutForm
            bind:paymentMethod
            initialAddresses={data.addresses}
            initialEmail={data.email}
            onSubmit={(input: CompleteCheckoutInput) => checkout.mutate(input)}
            onGovernorateChange={(next: AddressGovernoratesEnum | null) =>
              (governorate = next)}
          />

          <div class="block xl:hidden">
            <OrderSummary
              {cart}
              {subtotal}
              {governorate}
              {paymentMethod}
              isMobile
            />
          </div>
        </div>

        <!-- the button below stays disabled without items, so say why and point back to the store -->
        {#if !hasCartItems}
          <p
            class="text-sm text-pretty text-muted-foreground lg:self-end lg:text-end"
          >
            <ParaglideMessage message={m.checkout_emptyCart}>
              {#snippet link({ children })}
                <a
                  href={localizeHref("/products")}
                  class="text-foreground underline decoration-from-font underline-offset-4"
                >
                  {@render children?.()}
                </a>
              {/snippet}
            </ParaglideMessage>
          </p>
        {/if}

        {#if hasStockIssues}
          <p
            class="text-sm font-medium text-pretty text-destructive lg:self-end lg:text-end"
          >
            {m.checkout_stockIssues()}
          </p>
        {/if}

        {#if backorderTitles.length > 0}
          <Item.Root variant="muted">
            <Item.Media variant="icon">
              <ClockIcon />
            </Item.Media>
            <Item.Content>
              <Item.Title>
                <!-- one flex item, as the plain sentence was, so the title's gap doesn't split the names -->
                <span>
                  <ParaglideMessage
                    message={m.checkout_backorder_title}
                    inputs={{ count: backorderTitles.length }}
                  >
                    {#snippet list()}{@render backorderList()}{/snippet}
                  </ParaglideMessage>
                </span>
              </Item.Title>
              <Item.Description class="line-clamp-none text-pretty">
                <ParaglideMessage
                  message={m.checkout_backorder_description}
                  inputs={{
                    count: backorderTitles.length,
                    days: BACKORDER_LEAD_DAYS,
                  }}
                >
                  {#snippet whatsapp({ children })}
                    {#if data.whatsappNumber}
                      <a
                        href={whatsAppLink(data.whatsappNumber)}
                        target="_blank"
                        rel="noopener"
                      >
                        {@render children?.()}
                      </a>
                    {:else}
                      {@render children?.()}
                    {/if}
                  {/snippet}
                </ParaglideMessage>
                {m.returns_backorder()}
              </Item.Description>
            </Item.Content>
          </Item.Root>
        {/if}

        <p
          class="text-sm text-pretty text-muted-foreground lg:self-end lg:text-end"
        >
          <ParaglideMessage message={m.checkout_agreeToReturns}>
            {#snippet link({ children })}
              <a
                href={localizeHref("/returns")}
                class="text-foreground underline decoration-from-font underline-offset-4"
              >
                {@render children?.()}
              </a>
            {/snippet}
          </ParaglideMessage>
          <a href={localizeHref("/terms")} class="underline underline-offset-4">
            {m.info_terms_title()}
          </a>
          ·
          <a
            href={localizeHref("/privacy")}
            class="underline underline-offset-4"
          >
            {m.info_privacy_title()}
          </a>
        </p>

        <!-- pinned to the bottom on phones, but in flow at the end, so it never hides what's after it -->
        <div
          data-slot="checkout-bar"
          class="sticky bottom-0 z-30 -mx-6 border-t bg-background/90 px-6 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-xl lg:static lg:mx-0 lg:self-end lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none"
        >
          <Button
            class="w-full min-w-48 lg:w-fit"
            size="xl"
            type="submit"
            form="checkout-form"
            disabled={!hasCartItems || hasStockIssues || placingOrder}
          >
            {#if placingOrder}
              <Spinner data-icon="inline-start" />
            {:else}
              <LockIcon data-icon="inline-start" />
            {/if}
            {m.checkout_placeOrder()}
          </Button>
        </div>
      </div>
    </div>

    <!-- sticks under the navbar; taller than a laptop screen, so it scrolls on its own rather than cutting off the
         total -->
    <div
      class="hidden [scrollbar-width:none] xl:sticky xl:top-24 xl:block xl:max-h-[calc(100dvh-7rem)] xl:self-start xl:overflow-y-auto xl:rounded-3xl"
    >
      <OrderSummary {cart} {subtotal} {governorate} {paymentMethod} />
    </div>
  </MaxWidthWrapper>
</section>
