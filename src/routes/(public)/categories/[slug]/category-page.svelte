<script lang="ts">
  import { navigating, page } from "$app/state";
  import { localizedCopyProps } from "#lib/arabic.ts";
  import CategorySeoSection from "#lib/components/listing/category-seo-section.svelte";
  import ChipNav from "#lib/components/listing/chip-nav.svelte";
  import FiltersPanel, {
    type FilterParams,
  } from "#lib/components/listing/filters-panel.svelte";
  import MobileFilters from "#lib/components/listing/mobile-filters.svelte";
  import ProductList from "#lib/components/listing/product-list.svelte";
  import MaxWidthWrapper from "#lib/components/max-width-wrapper.svelte";
  import { getLocale } from "#lib/i18n/navigation.ts";
  import { categoryQuery } from "#lib/listing/filters.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { queryState } from "#lib/query-state.svelte.ts";
  import type { PageData } from "./$types";

  let { data }: { data: PageData } = $props();

  // every change is a navigation, so the server renders the list for the new URL; replace, as nuqs did
  // svelte-ignore state_referenced_locally
  const schema = categoryQuery(data.filterOptions.attributes, page.url.searchParams);
  const params = queryState(schema, {
    shallow: false,
    replace: true,
  }) as unknown as FilterParams;
  const pending = $derived(navigating.to?.url.pathname === page.url.pathname);
  const locale = getLocale();

  function clearFilters() {
    void params.set(Object.fromEntries(Object.keys(schema).map((key) => [key, null])));
  }

  async function loadPage(cursor: string) {
    const { trpc } = await import("#lib/trpc.ts");
    return trpc.public.categories.queries.getProductsPage.query({
      ...data.input,
      cursor,
    });
  }
</script>

{#snippet filtersPanel()}
  <FiltersPanel filters={data.filterOptions} {params} onClear={clearFilters} />
{/snippet}

<MaxWidthWrapper class="pt-28 pb-12 md:pt-36">
  <header class="max-w-2xl space-y-3">
    <h1 class="text-headline-sm text-balance md:text-display-sm">
      {#if data.seoHeading}
        {data.seoHeading}
      {:else}
        <bdi {...localizedCopyProps(locale, data.category.fallback?.name)}>
          {data.category.name}
        </bdi>
      {/if}
    </h1>
    <!-- dir="auto" for copy of unknown language; on the Arabic site the read model says which it is -->
    <p
      dir="auto"
      class="text-body-lg text-pretty text-muted-foreground"
      {...localizedCopyProps(locale, data.category.fallback?.description)}
    >
      <!-- the name is a heading already, and singular names ("Mouse") don't fit inside a sentence -->
      {data.category.description ?? m.products_category_fallbackDescription()}
    </p>
  </header>

  <div class="mt-8 flex flex-col gap-3">
    <ChipNav label={m.products_chips_label()} chips={data.chips} level="primary" />
    {#each data.subChipRows as row (row.chips[0]!.href)}
      <ChipNav label={row.label} chips={row.chips} level="secondary" />
    {/each}
  </div>

  <div class="mt-10 grid gap-10 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-12">
    <aside aria-label={m.products_filters_title()} class="hidden lg:block">
      <div class="sticky top-24">{@render filtersPanel()}</div>
    </aside>

    <section aria-labelledby="products-heading" class="min-w-0 space-y-8">
      <h2 id="products-heading" class="sr-only">{m.products_listing_heading()}</h2>
      <div class="lg:hidden">
        <MobileFilters>{@render filtersPanel()}</MobileFilters>
      </div>

      <ProductList
        page={data.page}
        {loadPage}
        {pending}
        hasFilters={data.hasFilters}
        onClearFilters={clearFilters}
      />
    </section>
  </div>

  {#if data.seo}
    <CategorySeoSection seo={data.seo} />
  {/if}
</MaxWidthWrapper>
