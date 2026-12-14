<script lang="ts">
  import InfoPage from "#lib/components/info-page.svelte";
  import { GOVERNORATES } from "#lib/checkout/governorates.ts";
  import { getLocale } from "#lib/i18n/navigation.ts";
  import type { AddressGovernoratesEnum } from "#lib/schemas/entities/address.ts";
  import { SHIPPING_RATES } from "#lib/shipping-rates.ts";
  import { BACKORDER_LEAD_DAYS } from "#lib/utils/cart-stock.ts";
  import { formatCurrency } from "#lib/utils/format-currency.ts";
  import { m } from "#lib/paraglide/messages.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  const regions = Object.keys(SHIPPING_RATES) as AddressGovernoratesEnum[];
  const fees = [...new Set(Object.values(SHIPPING_RATES))].sort(
    (a, b) => a - b,
  );
  const list = new Intl.ListFormat(getLocale());
</script>

<InfoPage meta={data.meta} title={m.info_shipping_title()}>
  <p>{m.info_shipping_intro()}</p>
  <table class="w-full text-start">
    <thead>
      <tr>
        <th scope="col" class="text-start">{m.info_shipping_regions()}</th>
        <th scope="col" class="text-end whitespace-nowrap">
          {m.info_shipping_fee()}
        </th>
      </tr>
    </thead>
    <tbody>
      {#each fees as fee (fee)}
        {@const names = regions
          .filter((region) => SHIPPING_RATES[region] === fee)
          .map((region) => GOVERNORATES[region]())}
        <tr>
          <th scope="row" class="text-start">{list.format(names)}</th>
          <td
            class="text-end align-top font-medium whitespace-nowrap tabular-nums"
          >
            {formatCurrency(fee)}
          </td>
        </tr>
      {/each}
    </tbody>
  </table>
  <h2>{m.info_shipping_time()}</h2>
  <p>{m.info_shipping_delivery()}</p>
  <p>{m.info_shipping_backorder({ days: BACKORDER_LEAD_DAYS })}</p>
  <h2>{m.info_shipping_payment()}</h2>
  <ul>
    <li>{m.info_shipping_cod()}</li>
    <li>{m.info_shipping_transfer()}</li>
  </ul>
  <p>{m.info_shipping_methods()}</p>
</InfoPage>
