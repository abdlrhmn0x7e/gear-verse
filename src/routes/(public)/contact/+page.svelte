<script lang="ts">
  import InfoPage from "#lib/components/info-page.svelte";
  import WhatsAppNumberLink from "#lib/components/whatsapp-number-link.svelte";
  import { STORE_EMAIL } from "#lib/seo/site.ts";
  import { localizeHref } from "#lib/i18n/navigation.ts";
  import { m } from "#lib/paraglide/messages.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<InfoPage meta={data.meta} title={m.info_contact_title()}>
  <p>{m.info_contact_online()}</p>
  <h2>{m.info_contact_email()}</h2>
  <p><a href={`mailto:${STORE_EMAIL}`} dir="ltr">{STORE_EMAIL}</a></p>
  {#if data.whatsappNumber}
    <h2>{m.info_contact_whatsapp()}</h2>
    <p><WhatsAppNumberLink number={data.whatsappNumber} /></p>
  {/if}
  <h2>{m.info_contact_order()}</h2>
  <p>{m.info_contact_details()}</p>
  <ul>
    <li><a href={localizeHref("/orders")}>{m.footer_myOrders()}</a></li>
    <li><a href={localizeHref("/returns")}>{m.footer_returns()}</a></li>
  </ul>
</InfoPage>
