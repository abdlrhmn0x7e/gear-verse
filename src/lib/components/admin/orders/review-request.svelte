<script lang="ts">
  import { PUBLIC_APP_URL } from "$app/env/public";
  import type { OrderDetails } from "#lib/admin/orders/orders.ts";
  import CopyButton from "#lib/components/admin/copy-button.svelte";
  import WhatsappActions from "#lib/components/admin/whatsapp-actions.svelte";
  import Heading from "#lib/components/heading.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { localizeHref } from "#lib/i18n/navigation.ts";
  import type { Locale } from "#lib/i18n/routing.ts";
  import { productReviewPath } from "#lib/orders/review-links.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { toWhatsAppNumber, whatsAppLink } from "#lib/whatsapp.ts";

  let {
    products,
    phone,
  }: {
    products: OrderDetails["reviewProducts"];
    phone?: string;
  } = $props();

  let locale = $state<Locale>("ar");
  const links = $derived(
    products
      .filter((p) => !p.reviewed)
      .map((product) => ({
        ...product,
        url: new URL(
          localizeHref(productReviewPath(product.slug), { locale }),
          PUBLIC_APP_URL,
        ).href,
      })),
  );
  const number = $derived(phone && toWhatsAppNumber(phone));
  const message = $derived(
    [
      m.orders_reviewRequest({}, { locale }),
      ...links.map(({ title, url }) => `${title}\n${url}`),
    ].join("\n\n"),
  );
</script>

{#if links.length}
  <section class="space-y-3">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <Heading level={4}>Request a review</Heading>
      <div class="flex gap-1" role="group" aria-label="Message language">
        {#each ["ar", "en"] as language (language)}
          <Button
            size="xs"
            variant={locale === language ? "secondary" : "ghost"}
            aria-pressed={locale === language}
            onclick={() => (locale = language === "ar" ? "ar" : "en")}
          >
            {language === "ar" ? "Arabic" : "English"}
          </Button>
        {/each}
      </div>
    </div>
    <p class="text-sm text-muted-foreground">
      Copy a link or open a WhatsApp draft for products the customer has
      received and hasn’t reviewed yet.
    </p>
    <ul class="space-y-2">
      {#each links as link (link.productId)}
        <li class="flex items-center justify-between gap-2 text-sm">
          <bdi class="line-clamp-2 min-w-0">{link.title}</bdi>
          <CopyButton
            text={link.url}
            label={`Copy review link for ${link.title}`}
            success="Review link copied"
          />
        </li>
      {/each}
    </ul>
    <div class="flex flex-wrap gap-2">
      <WhatsappActions
        confirmation={{
          message,
          whatsApp: number ? whatsAppLink(number, message) : null,
        }}
      />
    </div>
  </section>
{/if}
