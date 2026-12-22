<script lang="ts">
  import StarIcon from "~icons/lucide/star";
  import { m } from "#lib/paraglide/messages.js";

  /** How many of these reviews gave each rating. Render it only when there are some. */
  let { reviews }: { reviews: { rating: number }[] } = $props();

  const rows = $derived(
    [5, 4, 3, 2, 1].map((stars) => ({
      stars,
      count: reviews.filter((review) => review.rating === stars).length,
    })),
  );
</script>

<ul
  class="mt-3 flex w-full max-w-md flex-col gap-3 rounded-3xl bg-card p-6 text-sm tabular-nums"
>
  {#each rows as { stars, count } (stars)}
    <li>
      <span class="sr-only">
        {m.products_reviews_stars({ rating: stars })}: {m.products_reviews_count(
          { count },
        )}
      </span>
      <div aria-hidden="true" class="flex items-center gap-3">
        <span class="flex items-center gap-1 font-medium">
          {stars}
          <StarIcon class="size-3.5 *:fill-current" />
        </span>
        <span class="h-2 flex-1 rounded-full bg-foreground/10">
          {#if count > 0}
            <!-- one review among many still shows as a dot -->
            <span
              class="block h-full min-w-2 rounded-full bg-primary"
              style:width="{(count / reviews.length) * 100}%"
            ></span>
          {/if}
        </span>
        <span class="min-w-4 text-end text-muted-foreground">{count}</span>
      </div>
    </li>
  {/each}
</ul>
