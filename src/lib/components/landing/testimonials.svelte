<script lang="ts">
  import ArrowRightIcon from "~icons/lucide/arrow-right";
  import MaxWidthWrapper from "#lib/components/max-width-wrapper.svelte";
  import ReviewCard from "#lib/components/reviews/review-card.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { localizeHref } from "#lib/i18n/navigation.ts";
  import type { HomePage } from "#lib/landing/home-page.server.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { cn } from "#lib/utils/cn.ts";
  import SectionHeader from "./section-header.svelte";

  /** Three to six featured reviews; the page leaves the section out with fewer. */
  let { reviews }: { reviews: HomePage["reviews"] } = $props();
</script>

<section class="py-12 md:py-16" aria-labelledby="testimonials-heading">
  <MaxWidthWrapper>
    <div class="space-y-12 rounded-[2rem] bg-card p-6 sm:p-12 lg:p-16">
      <SectionHeader
        id="testimonials-heading"
        title={m.landing_testimonials_title()}
        description={m.landing_testimonials_description()}
      >
        {#snippet action()}
          <Button
            variant="outline"
            class="self-start md:self-auto"
            href={localizeHref("/reviews")}
          >
            {m.products_reviews_all()}
            <ArrowRightIcon data-icon="inline-end" class="rtl:-scale-x-100" />
          </Button>
        {/snippet}
      </SectionHeader>

      <!-- four sit two by two, so the last row never holds one card alone -->
      <ul
        class={cn(
          "no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto *:w-[85%] *:shrink-0 *:snap-start md:grid md:grid-cols-2 md:gap-6 md:overflow-visible md:*:w-auto",
          reviews.length !== 4 && "lg:grid-cols-3",
        )}
      >
        {#each reviews as review (review.id)}
          <li>
            <ReviewCard
              {review}
              product={review.product}
              clamp
              class="h-full bg-raised"
            />
          </li>
        {/each}
      </ul>
    </div>
  </MaxWidthWrapper>
</section>
