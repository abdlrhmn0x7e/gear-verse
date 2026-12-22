<script lang="ts">
  import { onMount } from "svelte";
  import ProductDetails from "#lib/components/products/product-details.svelte";
  import { mountGoogleStoreWidget } from "#lib/components/reviews/google-store-widget.ts";
  import Reviews from "#lib/components/reviews/reviews.svelte";
  import Seo from "#lib/components/seo.svelte";
  import type { PageProps } from "./$types";

  let { data, params }: PageProps = $props();

  // Reviews replaces it after the visitor writes, edits or deletes one; the next product starts from its own
  let productReviews = $derived(data.reviews);

  onMount(mountGoogleStoreWidget);
</script>

<Seo meta={data.meta} jsonLd={data.jsonLd} />

<div class="pt-24 pb-12 md:pt-28">
  {#key data.product.id}
    <ProductDetails {...data} slug={params.slug} ratings={productReviews}>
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
