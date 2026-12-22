<script lang="ts">
  import { ParaglideMessage } from "@inlang/paraglide-js-svelte";
  import type { Snippet } from "svelte";
  import ArrowRightIcon from "~icons/lucide/arrow-right";
  import CheckIcon from "~icons/lucide/check";
  import CreditCardIcon from "~icons/lucide/credit-card";
  import HandCoinsIcon from "~icons/lucide/hand-coins";
  import PencilIcon from "~icons/lucide/pencil";
  import { canEditDeliveryAddress } from "#lib/orders/address.ts";
  import TruckIcon from "~icons/lucide/truck";
  import XIcon from "~icons/lucide/x";
  import BrandWhatsappIcon from "~icons/tabler/brand-whatsapp";
  import { GOVERNORATES } from "#lib/checkout/governorates.ts";
  import { Badge } from "#lib/components/ui/badge/index.ts";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { aramexTrackingUrl } from "#lib/aramex.ts";
  import { localizeHref } from "#lib/i18n/navigation.ts";
  import {
    nextSteps,
    orderTimeline,
    TIMELINE_STATE,
    type Order,
    type TimelineStep,
  } from "#lib/orders/status.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { cn } from "#lib/utils/cn.ts";
  import { formatCurrency } from "#lib/utils/format-currency.ts";
  import { formatDate } from "#lib/utils/format-date.ts";
  import { whatsAppLink } from "#lib/whatsapp.ts";
  import OrderStatusLabel from "./order-status-label.svelte";
  import OrderThumbnail from "./order-thumbnail.svelte";
  import ReviewProducts from "./review-products.svelte";

  /**
   * Everything about one order, as stacked sections: where it is, what happens next, what's in it, and where it goes.
   * Shared by the orders drawer and the order success page. Sections fill with
   * --input-background, which is the card gray on the page and white inside a drawer.
   */
  let {
    order,
    whatsappNumber,
    onRefresh,
    headingLevel = 3,
    class: className,
  }: {
    order: Order;
    /** E.164 from the store settings; without one the contact link is left out */
    whatsappNumber: string | null;
    /** Refresh the server-loaded checkout confirmation after an address change. */
    onRefresh?: () => Promise<void>;
    /** the section headings' level, one below the heading the details sit under */
    headingLevel?: 2 | 3;
    class?: string;
  } = $props();

  let editing = $state(false);
  let editor = $state<Promise<typeof import("./edit-address.svelte")>>();
  const heading = $derived(`h${headingLevel}`);
  const subheading = $derived(headingLevel === 2 ? "h3" : "h4");
  const address = $derived(order.address);
  const steps = $derived(
    orderTimeline({ ...order, formatDate: (date) => formatDate(date) }),
  );
  const next = $derived(nextSteps(order));
  const items = $derived(order.items ?? []);
  const subtotal = $derived(
    items.reduce((acc, item) => acc + item.quantity * item.price, 0),
  );
</script>

{#snippet section(title: string | undefined, children: Snippet)}
  <section class="rounded-2xl bg-input-background p-5">
    {#if title}
      <svelte:element this={heading} class="mb-4 font-medium">
        {title}
      </svelte:element>
    {/if}
    {@render children()}
  </section>
{/snippet}

{#snippet marker(state: TimelineStep["state"])}
  <span
    aria-hidden="true"
    class={cn(
      "flex size-6 shrink-0 items-center justify-center rounded-full",
      state === "done" && "bg-foreground text-background",
      state === "current" && "border-2 border-brand-text",
      state === "upcoming" && "border-2 border-border",
      state === "stopped" && "bg-muted-foreground text-background",
    )}
  >
    {#if state === "done"}
      <CheckIcon class="size-3.5" stroke-width="3" />
    {:else if state === "current"}
      <span class="size-2 rounded-full bg-brand-text"></span>
    {:else if state === "stopped"}
      <XIcon class="size-3.5" stroke-width="3" />
    {/if}
  </span>
{/snippet}

{#snippet status()}
  <ol class="flex flex-col">
    {#each steps as step, index (step.title)}
      {@const following = steps[index + 1]}
      <li
        aria-current={step.state === "current" ? "step" : undefined}
        class="relative flex gap-3 pb-5 last:pb-0"
      >
        {#if following}
          <span
            aria-hidden="true"
            class={cn(
              "absolute start-[11px] top-7 bottom-1 w-0.5 rounded-full",
              following.state === "upcoming" ? "bg-border" : "bg-foreground",
            )}
          ></span>
        {/if}
        {@render marker(step.state)}
        <div class="min-w-0 pt-0.5">
          <p
            class={cn(
              "font-medium",
              step.state === "upcoming" && "text-muted-foreground",
            )}
          >
            {step.title}
            <span class="sr-only">, {TIMELINE_STATE[step.state]()}</span>
          </p>
          {#if step.detail}
            <p class="text-sm text-pretty text-muted-foreground">
              {step.detail}
            </p>
          {/if}
        </div>
      </li>
    {/each}
  </ol>
  {#if order.trackingNumber && (order.status === "SHIPPED" || order.status === "DELIVERED")}
    <Button
      variant="outline"
      size="lg"
      class="mt-5"
      href={aramexTrackingUrl(order.trackingNumber)}
      target="_blank"
      rel="noopener"
    >
      <TruckIcon data-icon="inline-start" />
      {m.orders_details_trackPackage()}
    </Button>
  {/if}
{/snippet}

{#snippet whatsNext()}
  {#if typeof next === "string"}
    <p class="text-sm text-pretty text-muted-foreground">{next}</p>
  {:else}
    <ol class="flex flex-col gap-4">
      {#each next as step, index (step.title)}
        <li class="flex gap-3">
          <span
            aria-hidden="true"
            class="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-subtle text-xs font-medium text-brand-text tabular-nums"
          >
            {index + 1}
          </span>
          <div class="min-w-0 pt-0.5">
            <p class="font-medium">{step.title}</p>
            <p class="text-sm text-pretty text-muted-foreground">
              {step.body}
            </p>
          </div>
        </li>
      {/each}
    </ol>
  {/if}
  <div
    class="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center"
  >
    {#if whatsappNumber}
      <Button
        variant="outline"
        size="lg"
        href={whatsAppLink(
          whatsappNumber,
          m.common_whatsapp_orderQuestionNumbered({ id: String(order.id) }),
        )}
        target="_blank"
        rel="noopener"
      >
        <BrandWhatsappIcon data-icon="inline-start" />
        {m.orders_details_contactWhatsApp()}
      </Button>
    {/if}
    <Button variant="ghost" size="lg" href={localizeHref("/returns")}>
      {m.orders_details_returnsPolicy()}
      <ArrowRightIcon data-icon="inline-end" class="rtl:-scale-x-100" />
    </Button>
  </div>
{/snippet}

{#snippet itemList()}
  <ul class="flex flex-col gap-4">
    {#each items as item (item.id)}
      <li class="flex gap-4">
        <OrderThumbnail src={item.thumbnailUrl} alt="" size={64} />
        <div class="min-w-0 flex-1">
          <p class="line-clamp-2 text-sm font-medium">
            <bdi>{item.title}</bdi>
          </p>
          {#if item.values && item.values.length > 0}
            <p class="text-sm text-muted-foreground">
              <bdi>{item.values.join(", ")}</bdi>
            </p>
          {/if}
          {#if item.backorderedQuantity > 0}
            <Badge variant="warning" class="mt-1">
              {item.backorderedQuantity === item.quantity
                ? m.orders_details_backorder()
                : m.orders_details_partialBackorder({
                    backordered: item.backorderedQuantity,
                    quantity: item.quantity,
                  })}
            </Badge>
          {/if}
          {#if item.status}
            <OrderStatusLabel status={item.status} class="mt-1 flex text-xs" />
          {/if}
          <div
            class="mt-1 flex items-baseline justify-between gap-4 text-sm tabular-nums"
          >
            <p class="text-muted-foreground">
              {item.quantity} × {formatCurrency(item.price)}
            </p>
            <p class="font-medium">
              {formatCurrency(item.quantity * item.price)}
            </p>
          </div>
        </div>
      </li>
    {/each}
  </ul>

  <dl class="mt-5 flex flex-col gap-2 border-t pt-4 text-sm">
    <div class="flex justify-between gap-4">
      <dt class="text-muted-foreground">{m.orders_subtotal()}</dt>
      <dd class="tabular-nums">{formatCurrency(subtotal)}</dd>
    </div>
    {#if order.shippingFee !== null || order.status !== "CANCELLED"}
      <div class="flex justify-between gap-4">
        <dt class="text-muted-foreground">{m.orders_shipping()}</dt>
        <dd class="text-end">
          {order.shippingFee === null
            ? m.orders_details_shippingPending()
            : formatCurrency(order.shippingFee)}
        </dd>
      </div>
    {/if}
    <div class="flex items-baseline justify-between gap-4 pt-1">
      <dt class="font-medium">{m.orders_total()}</dt>
      <dd class="text-base font-medium tabular-nums">
        {formatCurrency(subtotal + (order.shippingFee ?? 0))}
        {#if order.shippingFee === null && order.status !== "CANCELLED"}
          <span class="text-sm font-normal text-muted-foreground">
            {m.orders_plusShipping()}
          </span>
        {/if}
      </dd>
    </div>
  </dl>
{/snippet}

{#snippet whereAndHow()}
  <div class="grid gap-6 sm:grid-cols-2">
    {#if address}
      <div class="min-w-0">
        <svelte:element this={subheading} class="mb-2 font-medium">
          {m.orders_details_deliveryAddress()}
        </svelte:element>
        <address class="text-sm text-muted-foreground not-italic">
          <!-- typed in Arabic or English, so each part is isolated from the punctuation around it -->
          <span class="block text-foreground">
            <bdi>{address.fullName}</bdi>
          </span>
          <span class="block">
            <ParaglideMessage message={m.orders_details_addressParts}>
              {#snippet first()}<bdi>
                  {address.buildingNameOrNumber}
                </bdi>{/snippet}
              {#snippet second()}<bdi>{address.address}</bdi>{/snippet}
            </ParaglideMessage>
          </span>
          {#if address.floor || address.apartment}
            <span class="block">
              {[
                address.floor &&
                  m.orders_details_floor({ floor: address.floor }),
                address.apartment &&
                  m.orders_details_apartment({ apartment: address.apartment }),
              ]
                .filter(Boolean)
                .join(m.orders_details_partSeparator())}
            </span>
          {/if}
          <span class="block">
            <ParaglideMessage message={m.orders_details_addressParts}>
              {#snippet first()}<bdi>{address.city}</bdi>{/snippet}
              {#snippet second()}{GOVERNORATES[address.governorate]()}{/snippet}
            </ParaglideMessage>
          </span>
          {#if address.additionalDetails}
            <span class="block"><bdi>{address.additionalDetails}</bdi></span>
          {/if}
          <span class="block tabular-nums" dir="ltr">
            {address.phoneNumber}
          </span>
        </address>
        {#if canEditDeliveryAddress(order.status, items)}
          <Button
            variant="outline"
            size="sm"
            class="mt-3"
            onclick={() => {
              editor ??= import("./edit-address.svelte");
              editing = true;
            }}
          >
            <PencilIcon data-icon="inline-start" />
            {m.orders_details_editAddress()}
          </Button>
        {/if}
        <!-- outlives the button and stays mounted once loaded: a drawer removed while open leaves the one under it scaled down -->
        {#if editor}
          {#await editor then { default: EditAddress }}
            <EditAddress
              bind:open={editing}
              orderId={order.id}
              {address}
              shippingFee={order.shippingFee}
              {onRefresh}
            />
          {/await}
        {/if}
      </div>
    {/if}

    <div class="min-w-0">
      <svelte:element this={subheading} class="mb-2 font-medium">
        {m.orders_details_payment()}
      </svelte:element>
      {#if order.paymentMethod === "COD"}
        <p class="flex items-center gap-2 text-sm">
          <HandCoinsIcon class="size-4 shrink-0" />
          {m.orders_details_cashOnDelivery()}
        </p>
      {:else}
        <p class="flex items-center gap-2 text-sm">
          <CreditCardIcon class="size-4 shrink-0" />
          {m.orders_details_onlinePayment()}
        </p>
      {/if}
    </div>
  </div>
{/snippet}

<div class={cn("flex flex-col gap-3", className)}>
  {@render section(m.orders_details_status(), status)}
  {#if order.reviewProducts.length}
    {#snippet productsToReview()}
      <ReviewProducts products={order.reviewProducts} />
    {/snippet}
    {@render section(m.orders_reviewHeading(), productsToReview)}
  {/if}
  {@render section(m.orders_details_whatsNext(), whatsNext)}
  {@render section(m.orders_details_items(), itemList)}
  {@render section(undefined, whereAndHow)}
</div>
