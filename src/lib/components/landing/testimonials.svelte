<script lang="ts">
  import { ParaglideMessage } from "@inlang/paraglide-js-svelte";
  import MaxWidthWrapper from "#lib/components/max-width-wrapper.svelte";
  import StarRating from "#lib/components/reviews/star-rating.svelte";
  import { localizeHref } from "#lib/i18n/navigation.ts";
  import type { HomePage } from "#lib/landing/home-page.server.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { cn } from "#lib/utils/cn.ts";
  import SectionHeader from "./section-header.svelte";

  /** Per review count: columns that leave no hole in the row, as a young store has fewer than four. */
  const COLUMNS: Record<number, string> = {
    1: "*:w-full",
    2: "md:grid-cols-2",
    3: "lg:grid-cols-3",
    4: "md:grid-cols-2 xl:grid-cols-4",
  };

  /** Real product reviews only; the page leaves the section out until customers have left some. */
  let { reviews }: { reviews: HomePage["reviews"] } = $props();
</script>

<section class="py-12 md:py-16" aria-labelledby="testimonials-heading">
  <MaxWidthWrapper>
    <div class="space-y-12 rounded-[2rem] bg-card p-6 sm:p-12 lg:p-16">
      <SectionHeader
        id="testimonials-heading"
        title={m.landing_testimonials_title()}
        description={m.landing_testimonials_description()}
      />

      <ul
        class={cn(
          "no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto *:w-[85%] *:shrink-0 *:snap-start md:grid md:gap-6 md:overflow-visible md:*:w-auto",
          COLUMNS[reviews.length],
        )}
      >
        {#each reviews as review (review.id)}
          <li class="flex flex-col gap-5 rounded-3xl bg-raised p-6">
            <StarRating rating={review.rating} size="sm" />
            <blockquote
              dir="auto"
              class="line-clamp-8 text-body-lg leading-relaxed text-pretty wrap-anywhere"
            >
              {review.comment}
            </blockquote>
            <p class="mt-auto text-sm text-muted-foreground">
              <ParaglideMessage message={m.landing_testimonials_byline}>
                {#snippet name()}<bdi>{review.name}</bdi>{/snippet}
                {#snippet product()}<a
                    href={localizeHref(
                      `/products/${review.product.slug}#reviews-heading`,
                    )}
                    class="text-foreground underline decoration-from-font underline-offset-4"
                  >
                    <bdi>{review.product.title}</bdi>
                  </a>{/snippet}
              </ParaglideMessage>
            </p>
          </li>
        {/each}
      </ul>
    </div>
  </MaxWidthWrapper>
</section>
