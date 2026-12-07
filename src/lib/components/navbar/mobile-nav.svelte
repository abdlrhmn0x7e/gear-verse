<script lang="ts">
  import { page } from "$app/state";
  import type { Component, Snippet } from "svelte";
  import XIcon from "~icons/lucide/x";
  import ArrowRightIcon from "~icons/tabler/arrow-right";
  import ArrowUpRightIcon from "~icons/tabler/arrow-up-right";
  import BookIcon from "~icons/tabler/book";
  import WhatsappIcon from "~icons/tabler/brand-whatsapp";
  import BuildingStoreIcon from "~icons/tabler/building-store";
  import CategoryIcon from "~icons/tabler/category";
  import ChevronLeftIcon from "~icons/tabler/chevron-left";
  import ChevronRightIcon from "~icons/tabler/chevron-right";
  import FolderIcon from "~icons/tabler/folder";
  import HelpCircleIcon from "~icons/tabler/help-circle";
  import LanguageIcon from "~icons/tabler/language";
  import LoaderIcon from "~icons/lucide/loader";
  import LogoutIcon from "~icons/tabler/logout";
  import MessagePlusIcon from "~icons/tabler/message-plus";
  import ReceiptIcon from "~icons/tabler/receipt";
  import { localizedCopyProps } from "#lib/arabic.ts";
  import {
    account,
    signedInUser,
  } from "#lib/components/auth/account.svelte.ts";
  import GoogleSignInButton from "#lib/components/auth/google-sign-in-button.svelte";
  import { signOut } from "#lib/components/auth/sign-out.ts";
  import LocaleSwitch from "#lib/components/locale-switch.svelte";
  import Logo from "#lib/components/logo.svelte";
  import SocialLinks from "#lib/components/social-links.svelte";
  import type { SocialLink } from "#lib/components/social-links.ts";
  import ThemeSegmentedControl from "#lib/components/theme-segmented-control.svelte";
  import * as Avatar from "#lib/components/ui/avatar/index.ts";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as Drawer from "#lib/components/ui/drawer/index.ts";
  import { Skeleton } from "#lib/components/ui/skeleton/index.ts";
  import type { closeOnBack } from "#lib/hooks/close-on-back.svelte.ts";
  import { iconsMap } from "#lib/icons-map.ts";
  import { getLocale, localizeHref } from "#lib/i18n/navigation.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { formatWhatsAppNumber, whatsAppLink } from "#lib/whatsapp.ts";
  import type { MenuCategory } from "./menu-categories.ts";

  /**
   * The phone menu, laid out like iOS Settings: grouped rows with chevrons, the account first, and categories one level
   * deeper in a sheet that stacks on this one. Back, a swipe down or Escape closes the top sheet. A link anywhere in
   * the stack lands on its page with the whole stack closed, as the levels live in that page's history entry.
   */
  let {
    sheet,
    categories,
    whatsappNumber,
    socialLinks,
  }: {
    /** how many levels are open, kept in history so back closes the top one */
    sheet: ReturnType<typeof closeOnBack>;
    categories: MenuCategory[];
    /** E.164; the menu leaves the number out when the store has none */
    whatsappNumber: string | null;
    socialLinks: SocialLink[];
  } = $props();

  const locale = getLocale();
  const user = $derived(signedInUser());
  let signingOut = $state(false);

  // rows sit in rounded cards of the floating layer's field gray; the hairline between two rows starts at the label,
  // as iOS insets it past the icon
  const groupClassName = "overflow-hidden rounded-2xl bg-(--floating-field)";
  const rowItemClassName =
    "relative [&:not(:first-child)]:before:absolute [&:not(:first-child)]:before:start-12 [&:not(:first-child)]:before:end-0 [&:not(:first-child)]:before:top-0 [&:not(:first-child)]:before:h-px [&:not(:first-child)]:before:bg-border";
  const rowClassName =
    "aria-[current=page]:text-brand-text focus-visible:outline-focus active:bg-foreground/6 flex min-h-12 w-full items-center gap-3 px-4 text-[0.9375rem] font-medium transition-[background-color] duration-150 outline-none select-none focus-visible:outline-2 focus-visible:-outline-offset-2 [-webkit-touch-callout:none] touch-manipulation";
  const iconClassName = "size-5 shrink-0 text-muted-foreground";
  const chevronClassName =
    "text-muted-foreground/70 size-4 shrink-0 rtl:-scale-x-100";
</script>

{#snippet rowLink(
  href: string,
  Icon: Component<{ class?: string; "stroke-width"?: string }>,
  label: string | Snippet,
  iconClass = "",
)}
  <li class={rowItemClassName}>
    <a
      href={localizeHref(href)}
      aria-current={page.url.pathname === localizeHref(href)
        ? "page"
        : undefined}
      class={rowClassName}
    >
      <Icon class="{iconClassName} {iconClass}" stroke-width="1.75" />
      <span class="flex-1">
        {#if typeof label === "string"}{label}{:else}{@render label()}{/if}
      </span>
      <ChevronRightIcon class={chevronClassName} />
    </a>
  </li>
{/snippet}

{#snippet ordersRow()}
  {@render rowLink("/orders", ReceiptIcon, m.nav_myOrders())}
{/snippet}

<Drawer.Root
  bind:open={() => sheet.depth >= 1, (open) => !open && sheet.close(0)}
>
  <!-- like Base UI: focus the sheet, not its first link, so no ring shows on open -->
  <Drawer.Content initialFocus="content">
    <Drawer.Header
      class="flex-row items-center justify-between gap-4 pt-2 pb-2"
    >
      <Drawer.Title>
        {#snippet render({ props })}
          <a {...props} href={localizeHref("/")} class="w-fit">
            <Logo class="h-10" />
          </a>
        {/snippet}
      </Drawer.Title>
      <Drawer.Description class="sr-only">
        {m.nav_siteNavigation()}
      </Drawer.Description>
      <Drawer.Close aria-label={m.nav_closeMenu()}>
        {#snippet render({ props })}
          <Button variant="ghost" size="icon-lg" class="-me-2" {...props}>
            <XIcon />
          </Button>
        {/snippet}
      </Drawer.Close>
    </Drawer.Header>

    <Drawer.Body class="space-y-6 px-2 pt-2">
      <!-- the account leads, as the Apple Account does in Settings. Signed out, the Google button sits on the sheet
           itself, since an outlined control on the gray card would read as a field -->
      {#if account.pending}
        <Skeleton class="h-[8.5rem] rounded-2xl" />
      {:else if user}
        <ul class={groupClassName}>
          <li class="flex items-center gap-3 px-4 py-3">
            <Avatar.Root size="lg">
              <Avatar.Image src={user.image ?? undefined} alt="" />
              <Avatar.Fallback>{user.name?.charAt(0)}</Avatar.Fallback>
            </Avatar.Root>
            <div class="grid min-w-0 flex-1 leading-tight">
              <span class="truncate font-medium"><bdi>{user.name}</bdi></span>
              <span class="truncate text-sm text-muted-foreground">
                <bdi>{user.email}</bdi>
              </span>
            </div>
          </li>
          {@render ordersRow()}
          <li class={rowItemClassName}>
            <button
              type="button"
              disabled={signingOut}
              onclick={async () => {
                signingOut = true;
                await signOut().finally(() => (signingOut = false));
              }}
              class="{rowClassName} disabled:opacity-50"
            >
              {#if signingOut}
                <LoaderIcon class="{iconClassName} animate-spin" />
              {:else}
                <LogoutIcon class={iconClassName} stroke-width="1.75" />
              {/if}
              {m.nav_signOut()}
            </button>
          </li>
        </ul>
      {:else}
        <div class="space-y-6">
          <div class="space-y-3 px-2">
            <p class="text-sm text-pretty text-muted-foreground">
              {m.nav_signInPrompt()}
            </p>
            <GoogleSignInButton size="xl" class="w-full" />
          </div>
          <ul class={groupClassName}>{@render ordersRow()}</ul>
        </div>
      {/if}

      <section class="space-y-1.5">
        <h2 class="px-4 text-[0.8125rem] text-muted-foreground">
          {m.nav_shop()}
        </h2>
        <ul class={groupClassName}>
          {@render rowLink("/products", BuildingStoreIcon, m.nav_allProducts())}
          <li class={rowItemClassName}>
            <Drawer.Root
              bind:open={
                () => sheet.depth >= 2, (open) => !open && sheet.close(1)
              }
            >
              <button
                type="button"
                class={rowClassName}
                onclick={() => sheet.open()}
              >
                <CategoryIcon class={iconClassName} stroke-width="1.75" />
                <span class="flex-1 text-start">{m.nav_categories()}</span>
                <span class="text-muted-foreground tabular-nums">
                  {categories.length}
                </span>
                <ChevronRightIcon class={chevronClassName} />
              </button>

              <Drawer.Content initialFocus="content">
                <!-- an iOS navigation bar: back to the menu at the start, the level's title centred -->
                <Drawer.Header
                  class="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-2 pt-2 pb-2"
                >
                  <Drawer.Close>
                    {#snippet render({ props })}
                      <Button
                        variant="ghost"
                        size="lg"
                        class="justify-self-start px-3"
                        {...props}
                      >
                        <ChevronLeftIcon
                          data-icon="inline-start"
                          class="size-5 rtl:-scale-x-100"
                        />
                        {m.nav_menu()}
                      </Button>
                    {/snippet}
                  </Drawer.Close>
                  <Drawer.Title>{m.nav_categories()}</Drawer.Title>
                  <Drawer.Description class="sr-only">
                    {m.nav_shopByCategory()}
                  </Drawer.Description>
                </Drawer.Header>
                <Drawer.Body class="px-2 pt-2">
                  <ul class={groupClassName}>
                    {#each categories as category (category.slug)}
                      {#snippet name()}
                        <bdi
                          {...localizedCopyProps(
                            locale,
                            category.fallback.name,
                          )}
                        >
                          {category.name}
                        </bdi>
                      {/snippet}
                      {@render rowLink(
                        `/categories/${category.slug}`,
                        iconsMap.get(category.icon) ?? FolderIcon,
                        name,
                      )}
                    {/each}
                    <!-- "Shop everything" points onward, so it mirrors with the reading direction -->
                    {@render rowLink(
                      "/products",
                      ArrowRightIcon,
                      m.nav_shopEverything(),
                      "rtl:-scale-x-100",
                    )}
                  </ul>
                </Drawer.Body>
              </Drawer.Content>
            </Drawer.Root>
          </li>
          {@render rowLink("/guides", BookIcon, m.nav_guides())}
          {@render rowLink("/#faq", HelpCircleIcon, m.nav_faq())}
          {@render rowLink("/#request", MessagePlusIcon, m.nav_requestItem())}
        </ul>
      </section>

      <section class="space-y-1.5">
        <h2 class="px-4 text-[0.8125rem] text-muted-foreground">
          {m.nav_language()}
        </h2>
        <ul class={groupClassName}>
          <li class={rowItemClassName}>
            <LocaleSwitch class={rowClassName}>
              {#snippet children(name)}
                <LanguageIcon class={iconClassName} stroke-width="1.75" />
                <span class="flex-1">{@render name()}</span>
                <ChevronRightIcon class={chevronClassName} />
              {/snippet}
            </LocaleSwitch>
          </li>
        </ul>
      </section>

      <section class="space-y-1.5">
        <h2 class="px-4 text-[0.8125rem] text-muted-foreground">
          {m.nav_appearance()}
        </h2>
        <ul class={groupClassName}>
          <li class="p-2"><ThemeSegmentedControl /></li>
        </ul>
      </section>

      {#if whatsappNumber}
        <section class="space-y-1.5">
          <h2 class="px-4 text-[0.8125rem] text-muted-foreground">
            {m.nav_contact()}
          </h2>
          <ul class={groupClassName}>
            <li class={rowItemClassName}>
              <a
                href={whatsAppLink(whatsappNumber)}
                target="_blank"
                rel="noopener"
                class={rowClassName}
              >
                <WhatsappIcon class={iconClassName} stroke-width="1.75" />
                <span class="flex-1">{m.nav_whatsapp()}</span>
                <span
                  dir="ltr"
                  class="text-sm text-muted-foreground tabular-nums"
                >
                  {formatWhatsAppNumber(whatsappNumber)}
                </span>
                <ArrowUpRightIcon class={chevronClassName} />
              </a>
            </li>
          </ul>
        </section>
      {/if}

      <SocialLinks links={socialLinks} variant="ghost" class="justify-center" />
    </Drawer.Body>
  </Drawer.Content>
</Drawer.Root>
