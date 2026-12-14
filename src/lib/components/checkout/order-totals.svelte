<script lang="ts">
  import { Separator } from "#lib/components/ui/separator/index.ts";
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
  }: {
    subtotal: number;
    governorate: AddressGovernoratesEnum | null;
    paymentMethod: OrderPaymentMethod;
  } = $props();

  const shipping = $derived(governorate ? SHIPPING_RATES[governorate] : null);
</script>

<div class="space-y-4">
  <div class="flex items-center justify-between">
    <p class="font-medium text-muted-foreground">{m.orders_subtotal()}</p>
    <p class="text-lg font-medium">{formatCurrency(subtotal)}</p>
  </div>
  <div class="flex items-start justify-between gap-4">
    <div>
      <a
        href={localizeHref("/shipping")}
        class="font-medium text-muted-foreground underline underline-offset-4"
      >
        {m.orders_shipping()}
      </a>
      <p class="text-xs text-muted-foreground">{m.orders_totals_estimate()}</p>
    </div>
    <p class="text-end text-lg font-medium">
      {shipping === null
        ? m.orders_totals_pickGovernorate()
        : formatCurrency(shipping)}
    </p>
  </div>
</div>

{#if shipping !== null}
  {@const total = subtotal + shipping}
  <Separator />
  <div class="space-y-2 tabular-nums" aria-live="polite">
    <div class="flex items-center justify-between gap-4 text-lg font-medium">
      <span>{m.orders_total()}</span>
      <span>{formatCurrency(total)}</span>
    </div>
    <div class="flex justify-between gap-4 text-sm text-muted-foreground">
      <span>{m.checkout_payUpfront()}</span>
      <span>{formatCurrency(paymentMethod === "COD" ? shipping : total)}</span>
    </div>
    {#if paymentMethod === "COD"}
      <div class="flex justify-between gap-4 text-sm text-muted-foreground">
        <span>{m.checkout_payCourier()}</span>
        <span>{formatCurrency(subtotal)}</span>
      </div>
    {/if}
  </div>
{/if}
