<script lang="ts">
  import ArrowRightIcon from "~icons/lucide/arrow-right";
  import MaxWidthWrapper from "#lib/components/max-width-wrapper.svelte";
  import ReviewCard from "#lib/components/reviews/review-card.svelte";
  import ReviewSummary from "#lib/components/reviews/review-summary.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { localizeHref } from "#lib/i18n/navigation.ts";
  import type { HomePage } from "#lib/landing/home-page.server.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { cn } from "#lib/utils/cn.ts";

  let {
    reviews,
    summary,
  }: {
    /** one to six featured reviews; the page leaves the section out without any */
    reviews: HomePage["reviews"];
    /** over every approved review in the store, not only the featured ones */
    summary: HomePage["reviewSummary"];
  } = $props();
</script>

<section class="py-12 md:py-16" aria-labelledby="testimonials-heading">
  <MaxWidthWrapper class="flex flex-col gap-10 md:gap-12">
    <div class="flex flex-col items-center gap-3 text-center">
      <h2
        id="testimonials-heading"
        class="text-headline-sm text-balance md:text-headline"
      >
        {m.products_reviews_heading()}
      </h2>
      <div class="flex items-center gap-3">
        <ReviewSummary {...summary} />
      </div>
    </div>

    <!--
      A snap row on phones, where the next card peeks. From tablets up, centred rows, so one or two reviews don't
      leave a hole beside them. Four sit two by two.
    -->
    <ul
      class={cn(
        "-mx-6 no-scrollbar flex snap-x snap-mandatory scroll-px-6 gap-4 overflow-x-auto px-6 *:w-[80vw] *:shrink-0 *:snap-start max-md:*:only:w-full md:mx-0 md:flex-wrap md:justify-center md:gap-6 md:overflow-visible md:px-0 md:*:w-[calc(50%-0.75rem)]",
        reviews.length !== 4 && "lg:*:w-[calc((100%-3rem)/3)]",
      )}
    >
      {#each reviews as review (review.id)}
        <li>
          <ReviewCard
            {review}
            product={review.product}
            clamp
            class="h-full bg-card"
          />
        </li>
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
  </MaxWidthWrapper>
</section>
