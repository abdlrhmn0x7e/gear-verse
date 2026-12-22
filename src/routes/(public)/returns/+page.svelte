<script lang="ts">
  import type { Snippet } from "svelte";
  import { ParaglideMessage } from "@inlang/paraglide-js-svelte";
  import InfoPage from "#lib/components/info-page.svelte";
  import WhatsAppNumberLink from "#lib/components/whatsapp-number-link.svelte";
  import { m } from "#lib/paraglide/messages.js";
  import { STORE_EMAIL } from "#lib/seo/site.ts";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<!-- " on WhatsApp at +20 …", or the email address until a number is set -->
{#snippet contact()}
  {#if data.whatsappNumber}
    {@const whatsappNumber = data.whatsappNumber}
    <ParaglideMessage message={m.landing_faq_onWhatsApp}>
      {#snippet number()}<WhatsAppNumberLink
          number={whatsappNumber}
          message={m.common_whatsapp_reportIssue()}
        />{/snippet}
    </ParaglideMessage>
  {:else}
    (<a href={`mailto:${STORE_EMAIL}`} dir="ltr">{STORE_EMAIL}</a>)
  {/if}
{/snippet}

<InfoPage meta={data.meta} title={m.returns_metadata_title()}>
  <p>
    <ParaglideMessage message={m.returns_intro}>
      {#snippet faulty({ children }: { children?: Snippet })}<a href="#faulty">
          {@render children?.()}
        </a>{/snippet}
    </ParaglideMessage>
  </p>
  <p><ParaglideMessage message={m.returns_contact} {contact} /></p>

  <h2>{m.returns_change_heading()}</h2>
  <p>{m.returns_change_body()}</p>
  <ul>
    <li>{m.returns_change_sealed()}</li>
    <li>{m.returns_change_unopened()}</li>
  </ul>
  <p>{m.returns_change_reason()}</p>
  <p>{m.returns_change_check()}</p>

  <h2>{m.returns_steps_heading()}</h2>
  <ol>
    <li><ParaglideMessage message={m.returns_steps_message} {contact} /></li>
    <li>{m.returns_steps_confirm()}</li>
    <li>{m.returns_steps_inspect()}</li>
  </ol>

  <h2>{m.returns_shipping_heading()}</h2>
  <p>{m.returns_shipping_body()}</p>
  <p>{m.returns_shipping_faulty()}</p>

  <h2>{m.returns_refund_heading()}</h2>
  <p>{m.returns_refund_body()}</p>
  <ul>
    <li>{m.returns_refund_instapay()}</li>
    <li>{m.returns_refund_wallet()}</li>
    <li>{m.returns_refund_cod()}</li>
  </ul>

  <h2>{m.returns_exceptions_heading()}</h2>
  <p>{m.returns_exceptions_body()}</p>
  <ul>
    <li>{m.returns_exceptions_late()}</li>
    <li>{m.returns_exceptions_seal()}</li>
    <li>{m.returns_exceptions_used()}</li>
    <li>{m.returns_exceptions_hygiene()}</li>
    <li>{m.returns_exceptions_backorder()}</li>
  </ul>
  <p>{m.returns_exceptions_faulty()}</p>

  <h2>{m.returns_cancel_heading()}</h2>
  <p><ParaglideMessage message={m.returns_cancel_body} {contact} /></p>
  <p>{m.returns_backorder()}</p>

  <h2 id="faulty">{m.returns_defect_heading()}</h2>
  <p><ParaglideMessage message={m.returns_defect_body} {contact} /></p>
  <p>{m.returns_defect_remedy()}</p>
  <p>{m.returns_defect_misuse()}</p>

  <h2>{m.returns_note_heading()}</h2>
  <p>{m.returns_note_body()}</p>
</InfoPage>
