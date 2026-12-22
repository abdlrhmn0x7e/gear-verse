<script lang="ts">
  import StarIcon from "~icons/lucide/star";
  import { m } from "#lib/paraglide/messages.js";
  import { cn } from "#lib/utils/cn.ts";

  let {
    rating,
    size = "default",
  }: {
    /** an average fills its nearest whole star and is read out to one decimal */
    rating: number;
    size?: "sm" | "default";
  } = $props();
</script>

<div
  class="flex items-center gap-0.5"
  role="img"
  aria-label={m.products_reviews_stars({ rating: Number(rating.toFixed(1)) })}
>
  {#each [1, 2, 3, 4, 5] as star (star)}
    <StarIcon
      stroke-width="1.5"
      class={cn(
        size === "sm" ? "size-3.5" : "size-4",
        star <= Math.round(rating)
          ? "text-rating-edge *:fill-rating"
          : "text-muted-foreground",
      )}
    />
  {/each}
</div>
