<script lang="ts">
  import { PUBLIC_APP_URL } from "$app/env/public";
  import { createQuery } from "@tanstack/svelte-query";
  import CopyButton from "#lib/components/admin/copy-button.svelte";
  import WhatsappActions from "#lib/components/admin/whatsapp-actions.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { localizeHref } from "#lib/i18n/navigation.ts";
  import type { Locale } from "#lib/i18n/routing.ts";
  import {
    defaultReviewMessageTemplates,
    renderReviewMessage,
  } from "#lib/reviews/review-message.ts";
  import { reviewLinkPath } from "#lib/reviews/review.ts";
  import { trpc } from "#lib/trpc.ts";
  import { toWhatsAppNumber, whatsAppLink } from "#lib/whatsapp.ts";

  /** Open review links to copy one by one, or all in the store's WhatsApp message, in the customer's language. */
  let {
    links,
    phone,
  }: {
    /** `titles` are the products the link reviews, as the message lists them */
    links: { token: string; title: string; titles: string[] }[];
    /** the customer's, for a chat with the message typed in; without one the message can still be copied */
    phone?: string;
  } = $props();

  const LANGUAGES: { value: Locale; label: string }[] = [
    { value: "ar", label: "Arabic" },
    { value: "en", label: "English" },
  ];
  let locale = $state<Locale>("ar");
  const urls = $derived(
    links.map(({ token, ...link }) => ({
      ...link,
      url: new URL(
        localizeHref(reviewLinkPath(token), { locale }),
        PUBLIC_APP_URL,
      ).href,
    })),
  );
  const settings = createQuery(() => ({
    queryKey: ["admin", "settings", "get"],
    queryFn: () => trpc.admin.settings.queries.get.query(),
  }));
  const message = $derived(
    renderReviewMessage(
      (settings.data?.reviewMessageTemplates ?? defaultReviewMessageTemplates)[
        locale
      ],
      urls,
    ),
  );
  const number = $derived(phone && toWhatsAppNumber(phone));
</script>

<div class="space-y-3">
  <ul class="space-y-2">
    {#each urls as link (link.url)}
      <li
        class="flex items-center justify-between gap-2 rounded-xl bg-input-background px-3 py-2 text-sm"
      >
        <span class="min-w-0">
          <bdi class="block truncate font-medium">{link.title}</bdi>
          <span class="block truncate text-muted-foreground">{link.url}</span>
        </span>
        <CopyButton
          text={link.url}
          label={`Copy review link for ${link.title}`}
          success="Review link copied"
        />
      </li>
    {/each}
  </ul>
  <div class="flex flex-wrap items-center justify-between gap-2">
    <!-- held back until the store's own message is here -->
    <div class={["flex flex-wrap gap-2", settings.isPending && "invisible"]}>
      <WhatsappActions
        confirmation={{
          message,
          whatsApp: number ? whatsAppLink(number, message) : null,
        }}
      />
    </div>
    <div class="flex gap-1" role="group" aria-label="Message language">
      {#each LANGUAGES as language (language.value)}
        <Button
          size="xs"
          variant={locale === language.value ? "secondary" : "ghost"}
          aria-pressed={locale === language.value}
          onclick={() => (locale = language.value)}
        >
          {language.label}
        </Button>
      {/each}
    </div>
  </div>
</div>
