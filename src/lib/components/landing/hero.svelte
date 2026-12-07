<script lang="ts">
  import ArrowDownIcon from "~icons/lucide/arrow-down";
  import ArrowRightIcon from "~icons/lucide/arrow-right";
  import MaxWidthWrapper from "#lib/components/max-width-wrapper.svelte";
  import ProductCard, {
    type ProductCardItem,
  } from "#lib/components/products/product-card.svelte";
  import ProductCarouselItem from "#lib/components/products/product-carousel-item.svelte";
  import ProductCarousel from "#lib/components/products/product-carousel.svelte";
  import ProductRowItem from "#lib/components/products/product-row-item.svelte";
  import ProductRow from "#lib/components/products/product-row.svelte";
  import StoreTile from "#lib/components/products/store-tile.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { localizeHref } from "#lib/i18n/navigation.ts";
  import { m } from "#lib/paraglide/messages.js";

  /** Three products fill the row; fewer end on the store tile, more page through a carousel. */
  const ROW_COUNT = 3;

  let { products }: { products: ProductCardItem[] } = $props();
</script>

<section class="pt-28 pb-12 md:pt-32 md:pb-16">
  <MaxWidthWrapper class="space-y-10 md:space-y-12">
    <div class="space-y-6">
      <h1
        class="max-w-5xl text-display-sm text-balance sm:text-[3.5rem] lg:text-display"
      >
        {m.landing_hero_title()}
      </h1>

      <div
        class="flex flex-col items-start gap-8 md:flex-row md:items-end md:justify-between"
      >
        <p
          class="max-w-xl text-body-lg text-pretty text-muted-foreground md:text-xl/relaxed"
        >
          {m.landing_hero_description()}
        </p>
        <div class="flex w-full shrink-0 flex-col gap-3 sm:w-auto sm:flex-row">
          <Button size="xl" href={localizeHref("/products")}>
            {m.landing_hero_shop()}
            <ArrowRightIcon data-icon="inline-end" class="rtl:-scale-x-100" />
          </Button>
          <Button variant="outline" size="xl" href="#request">
            {m.landing_hero_request()}
            <ArrowDownIcon data-icon="inline-end" />
          </Button>
        </div>
      </div>
    </div>

    {#if products.length > ROW_COUNT}
      <!-- more pins than fit a row: page through them, ending on the way to the whole store -->
      <ProductCarousel label={m.landing_hero_trending()}>
        {#each products as product, index (product.id)}
          <ProductCarouselItem>
            <ProductCard
              {product}
              sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 80vw"
              eager={index === 0}
            />
          </ProductCarouselItem>
        {/each}
        <ProductCarouselItem>
          <StoreTile />
        </ProductCarouselItem>
      </ProductCarousel>
    {:else if products.length > 0}
      <ProductRow class="md:grid-cols-3">
        {#each products as product, index (product.id)}
          <ProductRowItem>
            <ProductCard
              {product}
              sizes="(min-width: 768px) 33vw, 80vw"
              eager={index === 0}
            />
          </ProductRowItem>
        {/each}
        {#if products.length < ROW_COUNT}
          <ProductRowItem>
            <StoreTile />
          </ProductRowItem>
        {/if}
      </ProductRow>
    {/if}
  </MaxWidthWrapper>
</section>
