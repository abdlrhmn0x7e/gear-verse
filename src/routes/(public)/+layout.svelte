<script lang="ts">
  import { browser } from "$app/env";
  import { useQueryClient } from "@tanstack/svelte-query";
  import {
    accountShapeScript,
    startAccount,
  } from "#lib/components/auth/account.svelte.ts";
  import Footer from "#lib/components/footer.svelte";
  import Navbar from "#lib/components/navbar/navbar.svelte";
  import { startSmoothScroll } from "#lib/components/smooth-scroll.ts";
  import { isCartOpen, setCartOpen } from "#lib/cart-drawer.ts";
  import { m } from "#lib/paraglide/messages.js";
  import type { LayoutProps } from "./$types";

  let { children, data }: LayoutProps = $props();

  const queryClient = useQueryClient();
  // once the page is idle: the session, the cart count, and eased wheel scrolling on desktop
  if (browser) {
    startAccount(queryClient);
    startSmoothScroll();
  }

  // the drawer's code loads the first time ?cart=true is in the URL, and stays for its closing animation
  let cartWanted = $state(false);
  $effect(() => {
    if (isCartOpen()) cartWanted = true;
  });
</script>

<svelte:head>
  <!-- eslint-disable-next-line svelte/no-at-html-tags -- a constant -->
  {@html accountShapeScript}
</svelte:head>

<a
  href="#main"
  class="sr-only surface-control z-[60] rounded-full text-sm font-medium focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:px-4 focus:py-2"
>
  {m.common_skipToContent()}
</a>

<Navbar
  categories={data.categories}
  whatsappNumber={data.whatsappNumber}
  socialLinks={data.socialLinks}
/>

<!-- the fixed header grows by the top inset, so the page moves down with it -->
<main id="main" class="flex-1 pt-[env(safe-area-inset-top)]">
  {@render children()}
</main>

<Footer
  categories={data.categories}
  whatsappNumber={data.whatsappNumber}
  socialLinks={data.socialLinks}
/>

{#if cartWanted}
  {#await import("#lib/components/cart/cart-drawer.svelte") then { default: CartDrawer }}
    <CartDrawer bind:open={isCartOpen, setCartOpen} />
  {/await}
{/if}
