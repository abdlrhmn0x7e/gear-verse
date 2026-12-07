<script lang="ts">
  import type { Snippet } from "svelte";
  import { ParaglideMessage } from "@inlang/paraglide-js-svelte";
  import ArrowDown01Icon from "~icons/hugeicons/arrow-down-01";
  import MaxWidthWrapper from "#lib/components/max-width-wrapper.svelte";
  import WhatsAppNumberLink from "#lib/components/whatsapp-number-link.svelte";
  import { localizeHref } from "#lib/i18n/navigation.ts";
  import { m } from "#lib/paraglide/messages.js";

  let {
    whatsappNumber,
    discordUrl,
  }: { whatsappNumber: string | null; discordUrl: string | null } = $props();

  const inlineLinkClassName =
    "text-foreground underline decoration-from-font underline-offset-4";

  /** In order. */
  const FAQ_ITEMS = [
    [m.landing_faq_items_about_question, m.landing_faq_items_about_answer],
    [m.landing_faq_items_request_question, m.landing_faq_items_request_answer],
    [
      m.landing_faq_items_delivery_question,
      m.landing_faq_items_delivery_answer,
    ],
    [m.landing_faq_items_payment_question, m.landing_faq_items_payment_answer],
    [m.landing_faq_items_returns_question, m.landing_faq_items_returns_answer],
    [
      m.landing_faq_items_tracking_question,
      m.landing_faq_items_tracking_answer,
    ],
    [
      m.landing_faq_items_authentic_question,
      m.landing_faq_items_authentic_answer,
    ],
    [
      m.landing_faq_items_deliveryTime_question,
      m.landing_faq_items_deliveryTime_answer,
    ],
    [m.landing_faq_items_damaged_question, m.landing_faq_items_damaged_answer],
  ] as const;
</script>

{#snippet numberLink(message: string)}
  {#if whatsappNumber}
    <WhatsAppNumberLink
      number={whatsappNumber}
      {message}
      class="{inlineLinkClassName} tabular-nums"
    />
  {/if}
{/snippet}

<!-- " on WhatsApp at +20 …", where a policy answer says to report a problem -->
{#snippet whatsapp()}
  {#if whatsappNumber}{" "}<ParaglideMessage message={m.landing_faq_onWhatsApp}>
      {#snippet number()}{@render numberLink(
          m.common_whatsapp_reportIssue(),
        )}{/snippet}
    </ParaglideMessage>{/if}
{/snippet}

<section id="faq" class="py-12 md:py-16" aria-labelledby="faq-heading">
  <MaxWidthWrapper
    class="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:gap-16"
  >
    <div class="space-y-4">
      <h2
        id="faq-heading"
        class="text-headline-sm text-balance md:text-headline"
      >
        {m.landing_faq_title()}
      </h2>
      <!-- WhatsApp is the main channel; Discord stands in only until a number is set -->
      {#if whatsappNumber}
        <p class="max-w-sm text-body-lg text-pretty text-muted-foreground">
          <ParaglideMessage message={m.landing_faq_askWhatsApp}>
            {#snippet number()}{@render numberLink(
                m.common_whatsapp_question(),
              )}{/snippet}
          </ParaglideMessage>
        </p>
      {:else if discordUrl}
        <p class="max-w-sm text-body-lg text-pretty text-muted-foreground">
          <ParaglideMessage message={m.landing_faq_askDiscord}>
            {#snippet discord({ children })}<a
                href={discordUrl}
                target="_blank"
                rel="noopener noreferrer"
                class={inlineLinkClassName}
              >
                {@render children?.()}
              </a>{/snippet}
          </ParaglideMessage>
        </p>
      {/if}
    </div>

    <!-- native details, one open at a time like the accordion it replaces, so the answers ship no JavaScript; the
         styles are the accordion primitive's -->
    <div class="flex w-full flex-col">
      {#each FAQ_ITEMS as [question, answer], index (index)}
        <details
          name="faq"
          open={index === 0}
          class="group/faq border-b [interpolate-size:allow-keywords] details-content:h-0 details-content:overflow-hidden details-content:transition-[height,content-visibility] details-content:[transition-behavior:allow-discrete] details-content:duration-200 details-content:ease-out open:details-content:h-auto motion-reduce:details-content:transition-none"
        >
          <summary
            class="relative flex cursor-pointer list-none items-center justify-between gap-6 rounded-md py-5 text-start text-base font-medium outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus [&::-webkit-details-marker]:hidden"
          >
            <h3>{question()}</h3>
            <ArrowDown01Icon
              stroke-width="1.5"
              class="pointer-events-none ms-auto size-5 shrink-0 text-muted-foreground transition-[rotate] duration-200 ease-out group-open/faq:rotate-180"
            />
          </summary>
          <div
            class="pt-0 pb-5 text-base text-pretty text-muted-foreground [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground [&_p:not(:last-child)]:mb-4"
          >
            <p>
              <ParaglideMessage message={answer} {whatsapp}>
                {#snippet request({ children }: { children?: Snippet })}<a
                    href="#request"
                    class={inlineLinkClassName}
                  >
                    {@render children?.()}
                  </a>{/snippet}
                {#snippet policy({ children }: { children?: Snippet })}<a
                    href={localizeHref("/returns")}
                    class={inlineLinkClassName}
                  >
                    {@render children?.()}
                  </a>{/snippet}
              </ParaglideMessage>
            </p>
          </div>
        </details>
      {/each}
    </div>
  </MaxWidthWrapper>
</section>
