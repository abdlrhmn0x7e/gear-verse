<script lang="ts" module>
  import type { ProductCardItem } from "#lib/components/products/product-card.svelte";

  export type ProductsPage = {
    data: ProductCardItem[];
    nextCursor: string | null;
  };

  // two columns on phones, three beside the 15rem filter column from xl, in a 1280px max-width with 32px gutters
  const CARD_SIZES =
    "(min-width: 1280px) 293px, (min-width: 1024px) calc(50vw - 188px), calc(50vw - 32px)";
</script>

<script lang="ts">
  import type { Snippet } from "svelte";
  import LoadMore from "#lib/components/load-more.svelte";
  import ProductCard, {
    productGridClassName,
  } from "#lib/components/products/product-card.svelte";
  import ProductCardSkeleton from "#lib/components/products/product-card-skeleton.svelte";
  import ProductsEmptyState from "./products-empty-state.svelte";

  /**
   * The server's first page, then each next page fetched in the browser as the end of the grid scrolls into view.
   * A new first page, from a filter change, starts over.
   */
  let {
    page,
    loadPage,
    pending = false,
    hasFilters,
    onClearFilters,
    header,
  }: {
    page: ProductsPage;
    loadPage: (cursor: string) => Promise<ProductsPage>;
    /** a filter change is loading the next first page */
    pending?: boolean;
    hasFilters: boolean;
    onClearFilters: () => void;
    header?: Snippet;
  } = $props();

  let list = $derived({ products: page.data, cursor: page.nextCursor });
  let sentinel = $state<HTMLDivElement | null>(null);
  let loading = false;

  async function loadNext() {
    const current = list;
    if (loading || !current.cursor) return;
    loading = true;
    try {
      const next = await loadPage(current.cursor);
      // a filter change while it loaded replaced the list; this page belongs to the old one
      if (list === current) {
        list = {
          products: [...current.products, ...next.data],
          cursor: next.nextCursor,
        };
      }
    } finally {
      loading = false;
    }
  }

  $effect(() => {
    // observed again after each page, so a sentinel still in view loads the next one
    void list;
    if (!sentinel) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) void loadNext();
    });
    observer.observe(sentinel);
    return () => observer.disconnect();
  });
</script>

{@render header?.()}
{#if pending}
  <div class={productGridClassName}>
    {#each { length: 6 }, index (index)}
      <ProductCardSkeleton />
    {/each}
  </div>
{:else if list.products.length === 0}
  <ProductsEmptyState {hasFilters} {onClearFilters} />
{:else}
  <div class={productGridClassName}>
    {#each list.products as product, index (product.id)}
      <ProductCard {product} sizes={CARD_SIZES} eager={index === 0} />
    {/each}
  </div>

  <LoadMore hasNextPage={list.cursor !== null} bind:ref={sentinel} />
{/if}
