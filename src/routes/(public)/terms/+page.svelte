<script lang="ts">
  import InfoPage from "#lib/components/info-page.svelte";
  import { localizeHref } from "#lib/i18n/navigation.ts";
  import { m } from "#lib/paraglide/messages.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<InfoPage meta={data.meta} title={m.info_terms_title()}>
  <h2>{m.info_terms_order()}</h2>
  <p>{m.info_terms_checkout()}</p>
  <p>{m.info_terms_confirm()}</p>
  <p>{m.returns_backorder()}</p>
  <h2>{m.info_terms_delivery()}</h2>
  <p>{m.products_payment_note()}</p>
  <p><a href={localizeHref("/shipping")}>{m.info_shipping_title()}</a></p>
  <h2>{m.footer_returns()}</h2>
  <p>{m.info_terms_returns()}</p>
  <ul>
    <li><a href={localizeHref("/returns")}>{m.returns_metadata_title()}</a></li>
    <li><a href={localizeHref("/contact")}>{m.info_contact_title()}</a></li>
  </ul>
</InfoPage>
