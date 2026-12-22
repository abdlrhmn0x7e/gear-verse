<script lang="ts">
  import ArrowRightIcon from "~icons/lucide/arrow-right";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { localizeHref } from "#lib/i18n/navigation.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { summarizeRatings } from "#lib/reviews/review.ts";
  import type {
    FeaturedReview,
    ProductReview,
  } from "#lib/reviews/reviews.server.ts";
  import ReviewBreakdown from "./review-breakdown.svelte";
  import ReviewCard from "./review-card.svelte";
  import ReviewSummary from "./review-summary.svelte";

  // shortcut: every review of the product at once; page them when a product passes 50 or so
  let {
    reviews,
    otherReviews,
  }: {
    /** the product's own, newest first */
    reviews: ProductReview[];
    /** reviews of other gear, shown while this product has none */
    otherReviews: FeaturedReview[];
  } = $props();
</script>

<section
  aria-labelledby="reviews-heading"
  class="flex flex-col gap-10 md:gap-12"
>
  <div class="flex flex-col items-center gap-3 text-center">
    <h2 id="reviews-heading" class="scroll-mt-28 text-headline-sm text-balance">
      {m.products_reviews_heading()}
    </h2>
    {#if reviews.length > 0}
      <div class="flex items-center gap-3">
        <ReviewSummary {...summarizeRatings(reviews)} />
      </div>
      <ReviewBreakdown {reviews} />
    {:else}
      <p class="text-pretty text-muted-foreground">
        {otherReviews.length > 0
          ? m.products_reviews_noneWithOthers()
          : m.products_reviews_none()}
      </p>
    {/if}
  </div>

  {#if reviews.length > 0 || otherReviews.length > 0}
    <!-- a snap row on phones so the next card peeks (like the home hero), three columns from tablets up -->
    <ul
      class="-mx-6 -my-2 no-scrollbar flex snap-x snap-mandatory scroll-px-6 gap-4 overflow-x-auto px-6 py-2 [contain:paint] *:w-[80vw] *:shrink-0 *:snap-start md:m-0 md:grid md:grid-cols-2 md:gap-6 md:overflow-visible md:p-0 md:[contain:none] md:*:w-auto lg:grid-cols-3"
    >
      {#each reviews as review (review.id)}
        <li><ReviewCard {review} class="h-full bg-card" /></li>
      {:else}
        {#each otherReviews as review (review.id)}
          <li>
            <ReviewCard {review} showProduct class="h-full bg-card" />
          </li>
        {/each}
      {/each}
    </ul>
    <Button
      variant="outline"
      class="self-center"
      href={localizeHref("/reviews")}
    >
      {m.products_reviews_all()}
      <ArrowRightIcon data-icon="inline-end" class="rtl:-scale-x-100" />
    </Button>
  {/if}
</section>
