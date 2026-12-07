<script lang="ts">
  import PayOnDelivery from "#lib/components/payment/pay-on-delivery.svelte";
  import { ParaglideMessage } from "@inlang/paraglide-js-svelte";
  import WhatsappIcon from "~icons/tabler/brand-whatsapp";
  import Logo from "#lib/components/logo.svelte";
  import SocialLinks from "#lib/components/social-links.svelte";
  import type { SocialLink } from "#lib/components/social-links.ts";
  import WhatsAppNumberLink from "#lib/components/whatsapp-number-link.svelte";
  import type { MenuCategory } from "#lib/components/navbar/menu-categories.ts";
  import { getLocale, localizeHref } from "#lib/i18n/navigation.ts";
  import { localizedCopyProps } from "#lib/arabic.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { cn } from "#lib/utils/cn.ts";

  let {
    categories,
    whatsappNumber,
    socialLinks,
  }: {
    categories: MenuCategory[];
    whatsappNumber: string | null;
    socialLinks: SocialLink[];
  } = $props();

  const locale = getLocale();

  const helpLinks = [
    { label: m.footer_guides, href: "/guides" },
    { label: m.footer_requestItem, href: "/#request" },
    { label: m.footer_faq, href: "/#faq" },
    { label: m.footer_myOrders, href: "/orders" },
    { label: m.footer_returns, href: "/returns" },
  ];

  // phones get a 44px row per link; the columns keep their spacing on desktop
  const linkClassName =
    "text-muted-foreground hover:text-foreground active:text-foreground pointer-coarse:inline-flex pointer-coarse:min-h-11 pointer-coarse:min-w-11 pointer-coarse:items-center rounded-sm transition-[color] duration-150 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";
</script>

<footer class="mx-auto w-full max-w-7xl px-4 pt-16 pb-8 md:px-6 lg:px-8">
  <!-- with a Contact column, tablets give the brand its own row so the three link columns have room for the number -->
  <div
    class={cn(
      "dark contrast-tile grid gap-12 rounded-3xl p-8 md:p-12",
      whatsappNumber
        ? "md:grid-cols-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]"
        : "md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]",
    )}
  >
    <div
      class={cn(
        "flex flex-col items-start gap-6",
        whatsappNumber && "md:col-span-3 lg:col-span-1",
      )}
    >
      <a
        href={localizeHref("/")}
        class="rounded-md outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus"
      >
        <Logo class="h-14" />
      </a>
      <p class="max-w-xs text-pretty text-muted-foreground">
        {m.footer_tagline()}
      </p>
      <SocialLinks links={socialLinks} />
    </div>

    <nav aria-label={m.footer_shop()} class="space-y-4">
      <h2 class="text-sm font-medium">{m.footer_shop()}</h2>
      <ul class="space-y-3 text-sm pointer-coarse:space-y-0">
        <li>
          <a href={localizeHref("/products")} class={linkClassName}>
            {m.footer_allProducts()}
          </a>
        </li>
        {#each categories as category (category.slug)}
          <li>
            <a
              href={localizeHref(`/categories/${category.slug}`)}
              class={linkClassName}
            >
              <bdi {...localizedCopyProps(locale, category.fallback.name)}>
                {category.name}
              </bdi>
            </a>
          </li>
        {/each}
      </ul>
    </nav>

    <nav aria-label={m.footer_help()} class="space-y-4">
      <h2 class="text-sm font-medium">{m.footer_help()}</h2>
      <ul class="space-y-3 text-sm pointer-coarse:space-y-0">
        {#each helpLinks as link (link.href)}
          <li>
            <a href={localizeHref(link.href)} class={linkClassName}>
              {link.label()}
            </a>
          </li>
        {/each}
      </ul>
    </nav>

    {#if whatsappNumber}
      <section aria-labelledby="footer-contact" class="space-y-4">
        <h2 id="footer-contact" class="text-sm font-medium">
          {m.footer_contact()}
        </h2>
        <div class="space-y-1.5 text-sm">
          <WhatsAppNumberLink
            number={whatsappNumber}
            class="inline-flex items-center gap-2 font-medium text-foreground tabular-nums transition-[color] duration-150 hover:text-primary"
          >
            <WhatsappIcon class="size-5 shrink-0" stroke-width="1.75" />
          </WhatsAppNumberLink>
          <p class="text-muted-foreground">{m.footer_chatOnWhatsApp()}</p>
        </div>
      </section>
    {/if}

    <PayOnDelivery
      label={m.footer_waysToPay()}
      note={m.footer_paymentNote()}
      class={cn(
        "border-t pt-8 md:col-span-3",
        whatsappNumber && "lg:col-span-4",
      )}
    />
  </div>

  <p class="px-2 pt-6 text-sm text-muted-foreground">
    <!-- the year and the Latin brand name are isolated, or an Arabic line would order them left to right -->
    <ParaglideMessage message={m.footer_copyright}>
      {#snippet year()}<bdi>{new Date().getFullYear()}</bdi>{/snippet}
      {#snippet brand({ children })}<bdi>{@render children?.()}</bdi>{/snippet}
    </ParaglideMessage>
  </p>
</footer>
