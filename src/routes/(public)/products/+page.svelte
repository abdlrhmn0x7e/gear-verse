<script lang="ts">
  import { navigating, page } from "$app/state";
  import { ParaglideMessage } from "@inlang/paraglide-js-svelte";
  import XIcon from "~icons/lucide/x";
  import ChipNav from "#lib/components/listing/chip-nav.svelte";
  import FiltersPanel from "#lib/components/listing/filters-panel.svelte";
  import MobileFilters from "#lib/components/listing/mobile-filters.svelte";
  import ProductList from "#lib/components/listing/product-list.svelte";
  import ProductsSort from "#lib/components/listing/products-sort.svelte";
  import MaxWidthWrapper from "#lib/components/max-width-wrapper.svelte";
  import Seo from "#lib/components/seo.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { storeQuery } from "#lib/listing/filters.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { queryState } from "#lib/query-state.svelte.ts";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  // every change is a navigation, so the server renders the list for the new URL; replace, as nuqs did
  const params = queryState(storeQuery, { shallow: false, replace: true });
  const pending = $derived(navigating.to?.url.pathname === page.url.pathname);

  function clearFilters() {
    void params.set({
      title: null,
      categories: null,
      brands: null,
      minPrice: null,
      maxPrice: null,
      sortBy: null,
    });
  }

  async function loadPage(cursor: string) {
    const { trpc } = await import("#lib/trpc.ts");
    return trpc.public.products.queries.getPage.query({ ...data.input, cursor });
  }
</script>

<Seo meta={data.meta} jsonLd={data.jsonLd} />

{#snippet filtersPanel()}
  <FiltersPanel
    filters={data.filterOptions}
    {params}
    clearDisabled={Object.keys(storeQuery).every(
      (key) => params[key as keyof typeof storeQuery] === null,
    )}
    onClear={clearFilters}
  />
{/snippet}

<!-- the search dialog sends Enter here, so say what was searched and how to undo it -->
{#snippet searchSummary()}
  {#if params.title}
    <div class="mb-6 flex items-center justify-between gap-3">
      <p class="min-w-0 truncate text-sm text-muted-foreground">
        <ParaglideMessage
          message={m.products_listing_resultsFor}
          inputs={{ query: params.title }}
        >
          {#snippet q({ children })}<span class="font-medium text-foreground"
              >{@render children?.()}</span
            >{/snippet}
          <!-- a Latin query keeps its order inside an Arabic sentence -->
          {#snippet bdi({ children })}<bdi>{@render children?.()}</bdi>{/snippet}
        </ParaglideMessage>
      </p>
      <Button
        variant="ghost"
        size="sm"
        onclick={() => void params.set({ title: null })}
      >
        <XIcon data-icon="inline-start" />
        {m.products_listing_clearSearch()}
      </Button>
    </div>
  {/if}
{/snippet}

<MaxWidthWrapper class="pt-28 pb-12 md:pt-36">
  <header class="max-w-2xl space-y-3">
    <h1 class="text-headline-sm text-balance md:text-display-sm">
      {m.products_store_title()}
    </h1>
    <p class="text-body-lg text-pretty text-muted-foreground">
      {m.products_store_description()}
    </p>
  </header>

  <div class="mt-8">
    <ChipNav label={m.products_chips_label()} chips={data.chips} level="primary" />
  </div>

  <div class="mt-10 grid gap-10 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-12">
    <aside aria-label={m.products_filters_title()} class="hidden lg:block">
      <div class="sticky top-24">{@render filtersPanel()}</div>
    </aside>

    <section aria-labelledby="products-heading" class="min-w-0 space-y-8">
      <h2 id="products-heading" class="sr-only">{m.products_listing_heading()}</h2>
      <div class="flex items-center justify-between gap-3 lg:justify-end">
        <MobileFilters class="lg:hidden">{@render filtersPanel()}</MobileFilters>
        <ProductsSort
          value={params.sortBy}
          onChange={(sortBy) => void params.set({ sortBy })}
        />
      </div>

      <ProductList
        page={data.page}
        {loadPage}
        {pending}
        hasFilters={data.hasFilters}
        onClearFilters={clearFilters}
        header={searchSummary}
      />
    </section>
  </div>
</MaxWidthWrapper>
