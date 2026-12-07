<script lang="ts">
  import ArrowRightIcon from "~icons/lucide/arrow-right";
  import MaxWidthWrapper from "#lib/components/max-width-wrapper.svelte";
  import ProductCard, {
    type ProductCardItem,
  } from "#lib/components/products/product-card.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { localizeHref } from "#lib/i18n/navigation.ts";
  import { m } from "#lib/paraglide/messages.js";
  import SectionHeader from "./section-header.svelte";

  /** The newest products the hero row isn't already showing. */
  let { products }: { products: ProductCardItem[] } = $props();
</script>

<section class="py-12 md:py-16" aria-labelledby="more-products-heading">
  <MaxWidthWrapper class="space-y-12">
    <SectionHeader
      id="more-products-heading"
      title={m.landing_moreProducts_title()}
    >
      {#snippet action()}
        <Button
          variant="outline"
          class="self-start md:self-auto"
          href={localizeHref("/products")}
        >
          {m.landing_moreProducts_shopAll()}
          <ArrowRightIcon data-icon="inline-end" class="rtl:-scale-x-100" />
        </Button>
      {/snippet}
    </SectionHeader>

    <div class="grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-6 lg:grid-cols-4">
      {#each products as product (product.id)}
        <ProductCard {product} />
      {/each}
    </div>
  </MaxWidthWrapper>
</section>
