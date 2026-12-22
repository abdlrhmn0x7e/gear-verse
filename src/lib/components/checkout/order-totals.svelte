<script lang="ts">
  import { paymentBreakdown } from "#lib/checkout/payment-breakdown.ts";
  import { localizeHref } from "#lib/i18n/navigation.ts";
  import type { OrderPaymentMethod } from "#lib/orders/status.ts";
  import { m } from "#lib/paraglide/messages.js";
  import type { AddressGovernoratesEnum } from "#lib/schemas/entities/address.ts";
  import { SHIPPING_RATES } from "#lib/shipping-rates.ts";
  import { formatCurrency } from "#lib/utils/format-currency.ts";

  let {
    subtotal,
    governorate,
    paymentMethod,
    deliveryNote,
  }: {
    subtotal: number;
    governorate: AddressGovernoratesEnum | null;
    paymentMethod: OrderPaymentMethod;
    deliveryNote: string;
  } = $props();

  const shipping = $derived(governorate ? SHIPPING_RATES[governorate] : null);
  const amounts = $derived(paymentBreakdown(subtotal, shipping, paymentMethod));
  const prepaid = $derived(paymentMethod === "ONLINE");
</script>

<div
  aria-live="polite"
  class="space-y-3 rounded-2xl border bg-background p-4 text-sm leading-snug text-foreground"
>
  <dl
    class="space-y-3 tabular-nums [&_dd]:max-w-1/2 [&_dd]:shrink-0 [&_dd]:text-end [&_dd]:text-base [&_dd]:font-semibold [&>div]:flex [&>div]:items-baseline [&>div]:justify-between [&>div]:gap-4"
  >
    <div class="border-b pb-3" class:text-brand-text={prepaid}>
      <dt class="font-semibold">
        {prepaid
          ? m.checkout_breakdown_fullPayment()
          : m.checkout_breakdown_total()}
        {#if prepaid}
          <span class="block text-xs font-normal text-muted-foreground">
            {shipping === null
              ? m.orders_totals_pickGovernorate()
              : m.checkout_breakdown_shippingIncluded({
                  price: formatCurrency(shipping),
                })}
          </span>
        {/if}
      </dt>
      <dd>
        <span class:text-lg={prepaid}>
          {formatCurrency(amounts.total ?? subtotal)}
        </span>
        {#if amounts.total === null}
          <span class="text-sm font-normal text-muted-foreground">
            {m.orders_plusShipping()}
          </span>
        {/if}
      </dd>
    </div>
    {#if !prepaid}
      <div class="text-brand-text">
        <dt class="font-semibold">
          {m.checkout_breakdown_deposit()}
          <span class="block text-xs font-normal text-muted-foreground">
            {m.checkout_breakdown_depositIncluded()}
          </span>
        </dt>
        <dd>
          {#if amounts.beforeDispatch === null}
            <span class="text-sm font-normal text-muted-foreground">
              {m.orders_totals_pickGovernorate()}
            </span>
          {:else}
            <span class="text-lg">
              {formatCurrency(amounts.beforeDispatch)}
            </span>
          {/if}
        </dd>
      </div>
    {/if}
    <div>
      <dt class="font-medium">{m.checkout_breakdown_onDelivery()}</dt>
      <dd>{formatCurrency(amounts.onDelivery)}</dd>
    </div>
  </dl>
  <a
    href={localizeHref("/shipping")}
    class="block border-t pt-3 text-xs text-muted-foreground underline underline-offset-4"
  >
    {deliveryNote}
  </a>
</div>
