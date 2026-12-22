<script lang="ts">
  import StarRating from "#lib/components/reviews/star-rating.svelte";
  import type { ProductReview } from "#lib/reviews/reviews.server.ts";

  /** The product's approved reviews; each opens where it can be moderated. */
  let { reviews }: { reviews: Omit<ProductReview, "governorate">[] } = $props();
</script>

{#if reviews.length === 0}
  <p class="text-sm text-muted-foreground">No approved reviews yet.</p>
{:else}
  <ul class="divide-y rounded-2xl bg-input-background">
    {#each reviews as review (review.id)}
      <li>
        <a
          href="/admin/reviews?reviewId={review.id}"
          class="flex flex-col gap-1 p-4 outline-none hover:underline focus-visible:outline-2 focus-visible:outline-focus"
        >
          <span class="flex items-center gap-2">
            <StarRating rating={review.rating} size="sm" />
            <bdi class="font-medium">{review.name}</bdi>
          </span>
          <span dir="auto" class="text-pretty text-muted-foreground">
            {review.comment}
          </span>
        </a>
      </li>
    {/each}
  </ul>
{/if}
