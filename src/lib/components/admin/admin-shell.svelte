<script lang="ts">
  import { MediaQuery } from "svelte/reactivity";
  import { page } from "$app/state";
  import * as Sidebar from "#lib/components/ui/sidebar/index.ts";
  import type { Snippet } from "svelte";
  import AdminSidebar from "./admin-sidebar.svelte";

  let { children }: { children: Snippet } = $props();

  // editors that want the width: anything below a product; the product list keeps the navigation open
  const COLLAPSE_SIDEBAR_ROUTES = [/^\/admin\/products\/[^/]+/];
  // a page at its full reading width: 80rem plus 2rem padding each side (PageLayout's "reading")
  const READING_WIDTH_REM = 84;
  // the open navigation's width in px (--sidebar-width)
  const OPEN_SIDEBAR_PX = 254;

  let inset = $state<HTMLElement | null>(null);
  let roomy = $state(false);
  // the gap only exists on desktop, so it is looked up again on crossing the breakpoint
  const mobile = new MediaQuery("max-width: 767px");

  // whether the page would keep its reading width with the navigation open; page and gap share the window, so
  // their sum holds while the navigation slides
  $effect(() => {
    void mobile.current;
    const gap = document.querySelector<HTMLElement>(
      '[data-slot="sidebar-gap"]',
    );
    if (!inset || !gap) return;
    const page = inset;
    const observer = new ResizeObserver(() => {
      const rem = Number.parseFloat(
        getComputedStyle(document.documentElement).fontSize,
      );
      roomy =
        page.offsetWidth + gap.offsetWidth - OPEN_SIDEBAR_PX >=
        READING_WIDTH_REM * rem;
    });
    observer.observe(page);
    observer.observe(gap);
    return () => observer.disconnect();
  });

  const collapse = $derived(
    COLLAPSE_SIDEBAR_ROUTES.some((route) => route.test(page.url.pathname)) &&
      !roomy,
  );
  // follows the route and the room on each change; a manual toggle holds until the next. The server renders an
  // editor folded, so it never animates out of an open frame.
  let open = $derived(!collapse);
</script>

<Sidebar.Provider bind:open>
  <AdminSidebar />
  <Sidebar.Inset bind:ref={inset} class="min-w-0">
    {@render children()}
  </Sidebar.Inset>
</Sidebar.Provider>
