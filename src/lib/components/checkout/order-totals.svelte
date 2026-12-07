<script lang="ts">
  import { Separator } from "#lib/components/ui/separator/index.ts";
  import { m } from "#lib/paraglide/messages.js";
  import type { AddressGovernoratesEnum } from "#lib/schemas/entities/address.ts";
  import { SHIPPING_RATES } from "#lib/shipping-rates.ts";
  import { formatCurrency } from "#lib/utils/format-currency.ts";

  /**
   * Subtotal and total for the checkout. The shipping fee shown is a starting rate: weight and remote areas can raise
   * it, and it's confirmed on WhatsApp after the order, so it isn't added to the total.
   */
  let {
    subtotal,
    governorate,
  }: {
    subtotal: number;
    /** the one picked in the checkout form, null until there is one */
    governorate: AddressGovernoratesEnum | null;
  } = $props();
</script>

<div class="space-y-4">
  <div class="flex items-center justify-between">
    <p class="font-medium text-muted-foreground">{m.orders_subtotal()}</p>
    <p class="text-lg font-medium">{formatCurrency(subtotal)}</p>
  </div>

  <div class="flex items-start justify-between gap-4">
    <div>
      <p class="font-medium text-muted-foreground">{m.orders_shipping()}</p>
      <p class="text-xs text-muted-foreground">{m.orders_totals_estimate()}</p>
    </div>

    {#if governorate}
      <div class="text-end">
        <p class="text-lg font-medium">
          {m.orders_totals_from({
            price: formatCurrency(SHIPPING_RATES[governorate]),
          })}
        </p>
        <p class="text-xs text-muted-foreground">
          {m.orders_totals_confirmedOnWhatsApp()}
        </p>
      </div>
    {:else}
      <p class="text-end text-muted-foreground">
        {m.orders_totals_pickGovernorate()}
      </p>
    {/if}
  </div>
</div>

<Separator />

<div class="flex items-center justify-between gap-4">
  <p class="font-medium text-muted-foreground">{m.orders_total()}</p>
  <p class="text-lg font-medium">
    {formatCurrency(subtotal)}
    <span class="text-sm font-normal text-muted-foreground">
      {m.orders_plusShipping()}</span
    >
  </p>
</div>
