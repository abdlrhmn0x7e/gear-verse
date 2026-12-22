<script lang="ts">
  import ProductDetails from "#lib/components/products/product-details.svelte";
  import Reviews from "#lib/components/reviews/reviews.svelte";
  import type { PageProps } from "./$types";

  let { data, params }: PageProps = $props();

  // Reviews replaces it after the visitor writes, edits or deletes one; the next product starts from its own
  let productReviews = $derived(data.reviews);
</script>

<svelte:head>
  <title>Preview | Gear Verse</title>
  <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<div class="pt-24 pb-12 md:pt-28">
  {#key data.product.id}
    <ProductDetails
      {...data}
      slug={params.slug}
      ratings={productReviews}
      preview
    >
      {#snippet reviews({ productId })}
        <Reviews
          {productId}
          productTitle={data.product.title}
          bind:reviews={productReviews}
          otherReviews={data.otherReviews}
        />
      {/snippet}
    </ProductDetails>
  {/key}
</div>
