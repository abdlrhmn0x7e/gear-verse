<script lang="ts">
  import MaxWidthWrapper from "#lib/components/max-width-wrapper.svelte";
  import ReviewCard from "#lib/components/reviews/review-card.svelte";
  import Seo from "#lib/components/seo.svelte";
  import * as Pagination from "#lib/components/ui/pagination/index.ts";
  import { localizeHref } from "#lib/i18n/navigation.ts";
  import { m } from "#lib/paraglide/messages.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  const pageHref = (page: number) =>
    localizeHref(page === 1 ? "/reviews" : `/reviews?page=${page}`);
</script>

<Seo meta={data.meta} />

<MaxWidthWrapper class="min-h-dvh space-y-10 pt-28 pb-24 md:pt-36">
  <header class="max-w-2xl space-y-3">
    <h1 class="text-headline-sm text-balance md:text-display-sm">
      {m.products_reviews_page_title()}
    </h1>
    <p class="text-body-lg text-pretty text-muted-foreground">
      {data.reviews.length > 0
        ? m.products_reviews_page_description()
        : m.products_reviews_page_empty()}
    </p>
  </header>

  <ul class="grid gap-4 md:grid-cols-2 md:gap-6 lg:grid-cols-3">
    {#each data.reviews as review (review.id)}
      <li>
        <ReviewCard {review} product={review.product} class="h-full bg-card" />
      </li>
    {/each}
  </ul>

  {#if data.pageCount > 1}
    <Pagination.Root aria-label={m.products_reviews_page_pagination()}>
      <Pagination.Content class="gap-3">
        {#if data.page > 1}
          <Pagination.Item>
            <Pagination.Previous
              href={pageHref(data.page - 1)}
              rel="prev"
              text={m.products_reviews_page_newer()}
              aria-label={m.products_reviews_page_newer()}
            />
          </Pagination.Item>
        {/if}
        <Pagination.Item class="text-sm text-muted-foreground tabular-nums">
          {m.products_reviews_page_position({
            page: data.page,
            pageCount: data.pageCount,
          })}
        </Pagination.Item>
        {#if data.page < data.pageCount}
          <Pagination.Item>
            <Pagination.Next
              href={pageHref(data.page + 1)}
              rel="next"
              text={m.products_reviews_page_older()}
              aria-label={m.products_reviews_page_older()}
            />
          </Pagination.Item>
        {/if}
      </Pagination.Content>
    </Pagination.Root>
  {/if}
</MaxWidthWrapper>
