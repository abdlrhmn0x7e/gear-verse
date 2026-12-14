<script lang="ts">
  import InfoPage from "#lib/components/info-page.svelte";
  import WhatsAppNumberLink from "#lib/components/whatsapp-number-link.svelte";
  import { m } from "#lib/paraglide/messages.js";
  import { STORE_EMAIL } from "#lib/seo/site.ts";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<InfoPage meta={data.meta} title={m.returns_metadata_title()}>
  <h2>{m.returns_change_heading()}</h2>
  <p>{m.returns_change_body()}</p>
  <p>{m.returns_change_hygiene()}</p>

  <h2>{m.returns_defect_heading()}</h2>
  <p>{m.returns_defect_body()}</p>

  <h2>{m.returns_report_heading()}</h2>
  <p>{m.returns_report_body()}</p>
  <ul>
    <li><a href={`mailto:${STORE_EMAIL}`} dir="ltr">{STORE_EMAIL}</a></li>
    {#if data.whatsappNumber}
      <li>
        {m.info_contact_whatsapp()}
        <WhatsAppNumberLink number={data.whatsappNumber} />
      </li>
    {/if}
  </ul>

  <h2>{m.returns_refund_heading()}</h2>
  <p>{m.returns_refund_collect()}</p>
  <p>{m.returns_refund_body()}</p>
  <p>{m.returns_note_body()}</p>
</InfoPage>
