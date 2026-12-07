<script lang="ts">
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import type { Snippet } from "svelte";
  import SlidersHorizontalIcon from "~icons/lucide/sliders-horizontal";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { closeOnBack } from "#lib/hooks/close-on-back.svelte.ts";
  import { m } from "#lib/paraglide/messages.js";

  /** The phone's "Filters" button; the sheet behind it loads on the first press. */
  let { class: className, children }: { class?: string; children: Snippet } =
    $props();

  const loadDrawer = () => import("./mobile-filters-drawer.svelte");
  const sheet = closeOnBack("filters");
  let wanted = $state(false);

  // Filters replace the sheet's history entry, so the entry under it keeps the query from before it opened, and
  // closing (back over the sheet's entry) would undo them. The latest query is carried down once it closes.
  let latest: string | null = null;
  $effect(() => {
    if (sheet.depth > 0) latest = page.url.href;
  });
  $effect(() => {
    if (sheet.depth > 0 || latest === null) return;
    const href = latest;
    latest = null;
    if (href !== page.url.href) void goto(href, { replace: true, reset: false });
  });
</script>

<Button
  variant="outline"
  class={className}
  onpointerdown={loadDrawer}
  onclick={() => {
    wanted = true;
    sheet.open();
  }}
>
  <SlidersHorizontalIcon data-icon="inline-start" />
  {m.products_filters_title()}
</Button>
{#if wanted}
  {#await loadDrawer() then { default: MobileFiltersDrawer }}
    <MobileFiltersDrawer
      bind:open={() => sheet.depth > 0, (open) => !open && sheet.close()}
      {children}
    />
  {/await}
{/if}
