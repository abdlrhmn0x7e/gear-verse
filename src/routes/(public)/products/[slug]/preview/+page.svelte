<script lang="ts">
  import ProductDetails from "#lib/components/products/product-details.svelte";
  import Reviews from "#lib/components/reviews/reviews.svelte";
  import type { PageProps } from "./$types";

  let { data, params }: PageProps = $props();
</script>

<svelte:head>
  <title>Preview | Gear Verse</title>
  <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<div class="pt-24 pb-12 md:pt-28">
  {#key data.product.id}
    <ProductDetails {...data} slug={params.slug} preview>
      {#snippet reviews({ productId })}
        <Reviews
          {productId}
          reviews={data.reviews}
          otherReviews={data.otherReviews}
        />
      {/snippet}
    </ProductDetails>
  {/key}
</div>
