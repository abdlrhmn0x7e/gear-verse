<script lang="ts">
  import ArrowRightIcon from "~icons/lucide/arrow-right";
  import FunnelXIcon from "~icons/lucide/funnel-x";
  import MessageSquarePlusIcon from "~icons/lucide/message-square-plus";
  import PackageSearchIcon from "~icons/lucide/package-search";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { localizeHref } from "#lib/i18n/navigation.ts";
  import { m } from "#lib/paraglide/messages.js";

  /** Every listing ends in a way forward: clear what narrowed it, request what isn't stocked, or go to the full store. */
  let {
    hasFilters,
    onClearFilters,
  }: { hasFilters: boolean; onClearFilters: () => void } = $props();
</script>

<div
  class="flex flex-col items-center gap-6 rounded-3xl bg-card px-6 py-20 text-center"
>
  <PackageSearchIcon stroke-width="1.5" class="size-10 text-muted-foreground" />
  <div class="max-w-sm space-y-2">
    <h2 class="text-title text-balance">
      {hasFilters ? m.products_empty_filteredTitle() : m.products_empty_emptyTitle()}
    </h2>
    <p class="text-pretty text-muted-foreground">
      {hasFilters ? m.products_empty_filteredBody() : m.products_empty_emptyBody()}
    </p>
  </div>
  <div class="flex flex-col gap-3 sm:flex-row">
    {#if hasFilters}
      <Button onclick={onClearFilters}>
        <FunnelXIcon data-icon="inline-start" />
        {m.products_filters_clear()}
      </Button>
    {:else}
      <!-- a route that opens WhatsApp with the request typed, so a plain link and a new tab -->
      <Button href="/request" target="_blank" rel="noopener">
        <MessageSquarePlusIcon data-icon="inline-start" />
        {m.products_empty_requestItem()}
      </Button>
    {/if}
    <Button variant="outline" href={localizeHref("/products")}>
      {m.products_empty_browseAll()}
      <ArrowRightIcon data-icon="inline-end" class="rtl:-scale-x-100" />
    </Button>
  </div>
</div>
