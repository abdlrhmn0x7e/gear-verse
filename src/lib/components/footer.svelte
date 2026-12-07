<script lang="ts">
  import { ParaglideMessage } from "@inlang/paraglide-js-svelte";
  import BanknoteIcon from "~icons/lucide/banknote";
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

  // shortcut: PayOnDelivery's tiles copied from legacy components/features/payment; use the payment component once
  // it is ported, with label and note passed in
  const payments = [
    { name: "Cash", label: "Cash" },
    {
      name: "InstaPay",
      logo: {
        src: "/payments/instapay.png",
        width: 152,
        height: 96,
        alt: "InstaPay",
      },
    },
    {
      name: "Vodafone Cash",
      logo: {
        src: "/payments/vodafone.svg",
        width: 141,
        height: 35,
        alt: "Vodafone",
      },
      label: "Cash",
    },
    {
      name: "Orange Cash",
      logo: {
        src: "/payments/orange.svg",
        width: 20,
        height: 20,
        alt: "Orange",
      },
      label: "Cash",
    },
    {
      name: "e& cash",
      logo: { src: "/payments/eand.svg", width: 530, height: 494, alt: "e&" },
      label: "cash",
    },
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

    <div
      class={cn(
        "@container border-t pt-8 md:col-span-3",
        whatsappNumber && "lg:col-span-4",
      )}
    >
      <div
        class="flex flex-col gap-3 @2xl:flex-row @2xl:items-center @2xl:justify-between @2xl:gap-8"
      >
        <div class="space-y-1">
          <p class="text-sm font-medium">{m.footer_waysToPay()}</p>
          <p class="max-w-sm text-sm text-pretty text-muted-foreground">
            {m.footer_paymentNote()}
          </p>
        </div>
        <ul aria-label={m.footer_waysToPay()} class="flex flex-wrap gap-2">
          {#each payments as method (method.name)}
            <li
              class="inline-flex h-11 items-center gap-1.5 rounded-xl bg-logo-tile px-3.5 text-sm font-semibold tracking-tight whitespace-nowrap text-logo-tile-foreground"
            >
              {#if method.logo}
                <img
                  src={method.logo.src}
                  alt={method.logo.alt}
                  width={method.logo.width}
                  height={method.logo.height}
                  loading="lazy"
                  decoding="async"
                  class="h-5 w-auto"
                />
              {:else}
                <BanknoteIcon class="size-5" stroke-width="1.75" />
              {/if}
              <!-- English keeps each wallet's own casing ("e& cash"); Arabic writes every one of them كاش, as the wallets do -->
              {#if method.label}
                {method.logo && locale === "en"
                  ? method.label
                  : m.products_payment_cash()}
              {/if}
            </li>
          {/each}
        </ul>
      </div>
    </div>
  </div>

  <p class="px-2 pt-6 text-sm text-muted-foreground">
    <!-- the year and the Latin brand name are isolated, or an Arabic line would order them left to right -->
    <ParaglideMessage message={m.footer_copyright}>
      {#snippet year()}<bdi>{new Date().getFullYear()}</bdi>{/snippet}
      {#snippet brand({ children })}<bdi>{@render children?.()}</bdi>{/snippet}
    </ParaglideMessage>
  </p>
</footer>
