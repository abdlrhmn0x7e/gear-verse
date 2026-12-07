<script lang="ts">
  import StarIcon from "~icons/lucide/star";
  import { m } from "#lib/paraglide/messages.js";
  import { cn } from "#lib/utils/cn.ts";

  let {
    rating,
    size = "default",
  }: { rating: number; size?: "sm" | "default" } = $props();
</script>

<div
  class="flex items-center gap-0.5"
  role="img"
  aria-label={m.products_reviews_stars({ rating })}
>
  {#each [1, 2, 3, 4, 5] as star (star)}
    <StarIcon
      stroke-width="1.5"
      class={cn(
        size === "sm" ? "size-3.5" : "size-4",
        star <= rating
          ? "fill-rating text-rating-edge"
          : "text-muted-foreground",
      )}
    />
  {/each}
</div>
