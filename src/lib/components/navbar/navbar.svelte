<script lang="ts">
  import { page } from "$app/state";
  import ChevronDownIcon from "~icons/lucide/chevron-down";
  import MenuIcon from "~icons/lucide/menu";
  import SearchIcon from "~icons/lucide/search";
  import ShieldUserIcon from "~icons/lucide/shield-user";
  import ShoppingBagIcon from "~icons/lucide/shopping-bag";
  import { account } from "#lib/components/auth/account.svelte.ts";
  import AccountButton from "#lib/components/auth/account-button.svelte";
  import { isCartOpen, setCartOpen } from "#lib/cart-drawer.ts";
  import LocaleSwitch from "#lib/components/locale-switch.svelte";
  import Logo from "#lib/components/logo.svelte";
  import type { SocialLink } from "#lib/components/social-links.ts";
  import ThemeToggle from "#lib/components/theme-toggle.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { Kbd } from "#lib/components/ui/kbd/index.ts";
  import { closeOnBack } from "#lib/hooks/close-on-back.svelte.ts";
  import { localizeHref } from "#lib/i18n/navigation.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { cn } from "#lib/utils/cn.ts";
  import CategoriesMenu from "./categories-menu.svelte";
  import type { MenuCategory } from "./menu-categories.ts";
  import { navTextClassName } from "./nav-text.ts";

  let {
    categories,
    whatsappNumber,
    socialLinks,
  }: {
    categories: MenuCategory[];
    whatsappNumber: string | null;
    socialLinks: SocialLink[];
  } = $props();

  // the search dialog, the search drawer and the phone menu load the first time they're wanted
  const loadSearchDialog = () =>
    import("#lib/components/search/search-dialog.svelte");
  const loadSearchDrawer = () =>
    import("#lib/components/search/search-drawer.svelte");
  const loadMobileNav = () => import("./mobile-nav.svelte");

  let searchOpen = $state(false);
  let searchWanted = $state(false);
  let searchTrigger = $state<HTMLButtonElement>();
  // the dialog renders beside the pill it grows out of
  let searchAnchor = $state<HTMLDivElement>();
  // the pill only animates once it has been opened, so it doesn't play its closing scale on load
  let searchAnimate = $state(false);

  function openSearch() {
    searchWanted = true;
    searchAnimate = true;
    searchOpen = true;
  }

  const searchSheet = closeOnBack("search");
  const menuSheet = closeOnBack("menu");
  let searchSheetWanted = $state(false);
  let menuWanted = $state(false);

  // the categories menu opens on hover after a moment, as legacy's 100ms navigation-menu delay did, and on click
  let menuOpen = $state(false);
  let menuTrigger = $state<HTMLButtonElement>();
  let menuPanel = $state<HTMLDivElement>();
  let hoverTimer: ReturnType<typeof setTimeout> | undefined;
  let openedByHoverAt = 0;

  function hoverMenu(open: boolean, event: PointerEvent) {
    if (event.pointerType !== "mouse") return;
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(
      () => {
        if (open && !menuOpen) openedByHoverAt = Date.now();
        menuOpen = open;
      },
      open ? 100 : 150,
    );
  }

  function toggleMenu() {
    clearTimeout(hoverTimer);
    // a click right after hovering it open is the same intent, not a second press to close it
    if (menuOpen && Date.now() - openedByHoverAt < 400) return;
    menuOpen = !menuOpen;
  }

  function closeMenu(focusTrigger = false) {
    clearTimeout(hoverTimer);
    menuOpen = false;
    if (focusTrigger) menuTrigger?.focus();
  }

  function onMenuTriggerKeydown(event: KeyboardEvent) {
    // the panel sits after the bar in the page, so Tab from the open trigger moves into it, as a menu would
    if (event.key === "Tab" && !event.shiftKey && menuOpen) {
      const first = menuPanel?.querySelector("a");
      if (first) {
        event.preventDefault();
        first.focus();
      }
    }
  }

  function onPanelKeydown(event: KeyboardEvent) {
    if (event.key !== "Tab") return;
    const links = [...(menuPanel?.querySelectorAll("a") ?? [])];
    const first = links[0];
    const last = links.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      menuTrigger?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      // back to the bar, on the item after the trigger
      event.preventDefault();
      closeMenu();
      menuTrigger
        ?.closest("li")
        ?.nextElementSibling?.querySelector("a")
        ?.focus();
    }
  }

  let header = $state<HTMLElement>();

  function onWindowKeydown(event: KeyboardEvent) {
    if (event.key === "Escape" && menuOpen) closeMenu(true);
    if (event.key === "k" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      if (searchOpen) searchOpen = false;
      else openSearch();
    }
  }

  function onWindowPointerdown(event: PointerEvent) {
    if (menuOpen && !header?.contains(event.target as Node)) closeMenu();
  }

  const isCurrent = (href: string) =>
    page.url.pathname === localizeHref(href) ? "page" : undefined;
</script>

<svelte:window
  onkeydown={onWindowKeydown}
  onpointerdown={onWindowPointerdown}
/>

<!-- The blur and tint live on a layer that runs 4rem past the bar and eases out (a smoothstep) from just under the links
     to its end, so the bar has no bottom edge and no band where it meets a dark panel; the links' row stays fully
     tinted, keeping muted links at 5.02:1 over the plum panel. The open categories menu or the open search turns the
     same layer into the opaque popover surface, and the fade starts in the menu's bottom padding. -->
<header
  bind:this={header}
  data-menu-open={menuOpen || undefined}
  class="group/header fixed inset-x-0 top-0 z-50 pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)] before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:-bottom-16 before:-z-10 before:bg-background/96 before:[mask-image:linear-gradient(to_bottom,#000_calc(100%_-_5rem),rgb(0_0_0/.94)_calc(100%_-_4.25rem),rgb(0_0_0/.78)_calc(100%_-_3.5rem),rgb(0_0_0/.57)_calc(100%_-_2.75rem),rgb(0_0_0/.35)_calc(100%_-_2rem),rgb(0_0_0/.16)_calc(100%_-_1.25rem),rgb(0_0_0/.03)_calc(100%_-_0.5rem),transparent)] before:backdrop-blur-xl before:backdrop-saturate-150 before:transition-[background-color] before:duration-200 has-data-[state=open]:before:bg-popover data-menu-open:before:bg-popover supports-backdrop-filter:before:bg-background/94"
>
  <div
    class="mx-auto flex h-16 w-full max-w-7xl items-center gap-6 px-4 md:px-6 lg:px-8"
  >
    <a
      href={localizeHref("/")}
      class="shrink-0 rounded-md outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus"
    >
      <Logo class="h-10 translate-y-0.5" />
    </a>

    <nav aria-label={m.nav_siteNavigation()} class="hidden md:block">
      <ul class="flex items-center">
        <li>
          <a
            href={localizeHref("/products")}
            aria-current={isCurrent("/products")}
            class={navTextClassName}
          >
            {m.nav_store()}
          </a>
        </li>
        <li
          onpointerenter={(event) => hoverMenu(true, event)}
          onpointerleave={(event) => hoverMenu(false, event)}
        >
          <button
            bind:this={menuTrigger}
            type="button"
            aria-expanded={menuOpen}
            aria-controls="categories-menu"
            onclick={toggleMenu}
            onkeydown={onMenuTriggerKeydown}
            class={cn(navTextClassName, "group")}
          >
            {m.nav_categories()}
            <ChevronDownIcon
              class="size-3.5 transition-[rotate] duration-200 ease-out group-aria-expanded:rotate-180"
            />
          </button>
        </li>
        <li>
          <a
            href={localizeHref("/guides")}
            aria-current={isCurrent("/guides")}
            class={navTextClassName}
          >
            {m.nav_guides()}
          </a>
        </li>
        <li>
          <a href={localizeHref("/#faq")} class={navTextClassName}>
            {m.nav_faq()}
          </a>
        </li>
      </ul>
    </nav>

    <!-- Icon buttons are 40px boxes around a 16px glyph, so they sit flush and the outlined shapes (search pill, sign-in
         pill or avatar) take a 12px margin: every visible gap comes out at 24px. Cart stays last, beside where its
         drawer slides in; the -me-3 puts the last glyph on the content edge, as the logo is on the other side. -->
    <div class="ms-auto -me-3 flex items-center">
      <div class="relative me-3 hidden lg:block" bind:this={searchAnchor}>
        <button
          bind:this={searchTrigger}
          type="button"
          aria-keyshortcuts="Control+K"
          aria-haspopup="dialog"
          aria-expanded={searchOpen}
          data-state={searchOpen ? "open" : "closed"}
          onpointerenter={loadSearchDialog}
          onfocus={loadSearchDialog}
          onclick={openSearch}
          class="group relative z-10 flex w-full cursor-text rounded-full text-start focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          <span
            class="relative z-10 flex h-9 w-60 items-center gap-2 ps-4 pe-14"
          >
            <SearchIcon
              class="size-4 text-muted-foreground transition-all duration-200 group-data-[state=open]:-translate-x-2 group-data-[state=open]:opacity-0 rtl:group-data-[state=open]:translate-x-2"
            />
            <span class="truncate text-sm text-muted-foreground duration-100">
              {m.nav_searchProducts()}
            </span>
          </span>
          <!-- the button names its shortcut with aria-keyshortcuts, so its name stays "Search products" -->
          <Kbd
            aria-hidden="true"
            class="absolute end-2 top-1/2 z-10 -translate-y-1/2"
          >
            Ctrl K
          </Kbd>
          <span
            class={cn(
              "surface-control absolute inset-0 rounded-full surface-field",
              searchAnimate &&
                "group-data-[state=closed]:animate-search-button-out group-data-[state=open]:animate-search-button-in",
            )}
          ></span>
        </button>
        {#if searchWanted && searchAnchor}
          {#await loadSearchDialog() then { default: SearchDialog }}
            <SearchDialog
              bind:open={searchOpen}
              anchor={searchAnchor}
              trigger={searchTrigger}
            />
          {/await}
        {/if}
      </div>

      <Button
        variant="ghost"
        size="icon-lg"
        class="lg:hidden"
        aria-label={m.nav_searchProducts()}
        onpointerdown={loadSearchDrawer}
        onclick={() => {
          searchSheetWanted = true;
          searchSheet.open();
        }}
      >
        <SearchIcon />
      </Button>
      {#if searchSheetWanted}
        {#await loadSearchDrawer() then { default: SearchDrawer }}
          <SearchDrawer
            bind:open={
              () => searchSheet.depth > 0,
              (open) => !open && searchSheet.close()
            }
          />
        {/await}
      {/if}

      {#if account.pending}
        <!-- an admin's link held from the last visit, so it doesn't push the bar over when the session arrives -->
        <span
          aria-hidden="true"
          class="hidden size-10 in-data-[account=admin]:block"
        ></span>
      {:else if account.user?.role === "admin"}
        <!-- the admin is English only and outside locale routing, so this link never takes a locale prefix -->
        <Button variant="ghost" size="icon-lg" href="/admin">
          <ShieldUserIcon />
          <span class="sr-only">{m.nav_admin()}</span>
        </Button>
      {/if}

      <!-- phones switch language and theme from the menu, keeping the bar to search, cart and menu -->
      <LocaleSwitch class={cn(navTextClassName, "hidden md:inline-flex")} />
      <ThemeToggle class="hidden md:inline-flex" />

      <AccountButton class="mx-3 hidden md:inline-flex" />

      <Button
        variant="ghost"
        size="icon-lg"
        aria-haspopup="dialog"
        aria-expanded={isCartOpen()}
        aria-label={account.pending
          ? m.nav_cart()
          : m.nav_cartWithCount({ count: account.cartCount })}
        onclick={() => setCartOpen(true)}
      >
        <ShoppingBagIcon />
        {#if account.cartCount > 0}
          <span
            class="absolute end-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[0.6875rem] font-medium text-primary-foreground tabular-nums"
          >
            {account.cartCount}
          </span>
        {/if}
      </Button>

      <Button
        variant="ghost"
        size="icon-lg"
        class="md:hidden"
        aria-haspopup="dialog"
        onpointerdown={loadMobileNav}
        onclick={() => {
          menuWanted = true;
          menuSheet.open();
        }}
      >
        <MenuIcon />
        <span class="sr-only">{m.nav_openMenu()}</span>
      </Button>
      {#if menuWanted}
        {#await loadMobileNav() then { default: MobileNav }}
          <MobileNav
            sheet={menuSheet}
            {categories}
            {whatsappNumber}
            {socialLinks}
          />
        {/await}
      {/if}
    </div>
  </div>

  <!-- in the bar's flow, so the open menu grows the bar and its tint and fade cover it -->
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <div
    bind:this={menuPanel}
    id="categories-menu"
    hidden={!menuOpen}
    role="region"
    aria-label={m.nav_categories()}
    onpointerenter={(event) => hoverMenu(true, event)}
    onpointerleave={(event) => hoverMenu(false, event)}
    onkeydown={onPanelKeydown}
    onclick={(event) => {
      if ((event.target as Element).closest("a")) closeMenu();
    }}
    class="relative mx-auto w-full max-w-7xl px-6 pt-2 pb-8 surface-floating max-md:hidden lg:px-8"
  >
    <CategoriesMenu {categories} />
  </div>

  <!-- Safari 26 paints the strip above the page (under the status bar, or the toolbar on a Mac) in the colour of a fixed
       bar at the top edge. It takes that colour from the background-color of the element at the edge and its
       ancestors, never from a pseudo-element, so with the tint on ::before it sampled pixels instead and kept the first
       colour it caught (a photo scrolling under the bar, the other theme). This strip hands it the bar's colour and
       paints nothing: the colour is clipped to its empty content box. -->
  <span
    aria-hidden="true"
    class="pointer-events-none absolute inset-x-0 top-0 h-0 bg-background bg-clip-content pb-3 group-has-data-[state=open]/header:bg-popover group-data-menu-open/header:bg-popover"
  ></span>
</header>
