<script lang="ts">
  import { ParaglideMessage } from "@inlang/paraglide-js-svelte";
  import Seo from "#lib/components/seo.svelte";
  import { m } from "#lib/paraglide/messages.js";
  import { formatWhatsAppNumber, whatsAppLink } from "#lib/whatsapp.ts";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<Seo meta={data.meta} jsonLd={data.jsonLd} />

<div class="mx-auto w-full max-w-7xl px-6 pt-28 pb-12 md:pt-36 lg:px-8">
  <header class="max-w-2xl">
    <h1 class="text-headline-sm md:text-display-sm text-balance">
      {m.returns_metadata_title()}
    </h1>
  </header>

  <article class="typeset mt-8 max-w-2xl md:mt-10">
    <h2>{m.returns_accept_heading()}</h2>
    <p>{m.returns_accept_body()}</p>
    <p>{m.returns_accept_qualify()}</p>
    <ul>
      <li>{m.returns_accept_report()}</li>
      <li>{m.returns_accept_evidence()}</li>
      <li>{m.returns_accept_inspect()}</li>
    </ul>

    <h2>{m.returns_approved_heading()}</h2>
    <ul>
      <li>{m.returns_approved_collect()}</li>
      <li>{m.returns_approved_refund()}</li>
    </ul>

    <h2>{m.returns_declined_heading()}</h2>
    <p>{m.returns_declined_intro()}</p>
    <ul>
      <li>{m.returns_declined_noDefect()}</li>
      <li>{m.returns_declined_misuse()}</li>
      <li>{m.returns_declined_late()}</li>
    </ul>

    <h2>{m.returns_note_heading()}</h2>
    <p>{m.returns_note_body()}</p>

    {#if data.whatsappNumber}
      {@const whatsappNumber = data.whatsappNumber}
      <h2>{m.returns_report_heading()}</h2>
      <p>
        <ParaglideMessage message={m.returns_report_body}>
          {#snippet number()}
            <!-- shortcut: WhatsAppNumberLink's markup inlined until the shared component is ported -->
            <a
              href={whatsAppLink(
                whatsappNumber,
                m.common_whatsapp_reportIssue(),
              )}
              target="_blank"
              rel="noopener"
              aria-label="WhatsApp {formatWhatsAppNumber(whatsappNumber)}"
              class="focus-visible:outline-focus rounded-sm whitespace-nowrap tabular-nums outline-none focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <span dir="ltr">{formatWhatsAppNumber(whatsappNumber)}</span>
            </a>
          {/snippet}
        </ParaglideMessage>
      </p>
    {/if}
  </article>
</div>
