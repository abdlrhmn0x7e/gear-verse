<script lang="ts">
  import { m } from "#lib/paraglide/messages.js";
  import StarRating from "./star-rating.svelte";

  /** The average rating and how many reviews it comes from. Render it only when there are some. */
  let { reviews }: { reviews: { rating: number }[] } = $props();

  const average = $derived(
    reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length,
  );
</script>

<!-- the stars' label already says the number -->
<span aria-hidden="true" class="font-medium tabular-nums">
  {average.toFixed(1)}
</span>
<StarRating rating={average} />
<span
  class="text-sm text-muted-foreground in-[a]:underline in-[a]:decoration-from-font in-[a]:underline-offset-4"
>
  {m.products_reviews_count({ count: reviews.length })}
</span>
