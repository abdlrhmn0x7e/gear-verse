<script lang="ts">
  import StarIcon from "~icons/lucide/star";
  import { m } from "#lib/paraglide/messages.js";
  import { cn } from "#lib/utils/cn.ts";

  /** Five stars to choose from, sent as `rating`. 0 while none is chosen. */
  let {
    value = $bindable(0),
    error,
    description,
  }: { value?: number; error?: string; description?: string } = $props();

  const uid = $props.id();
  let hovered = $state<number | null>(null);
  const shown = $derived(hovered ?? value);
</script>

<div class="grid gap-2">
  <p id="{uid}-label" class="text-sm font-medium">
    {m.products_reviews_rating()}
  </p>
  <div
    role="radiogroup"
    aria-required="true"
    aria-invalid={!!error}
    aria-labelledby="{uid}-label"
    aria-describedby={[
      description && `${uid}-description`,
      error && `${uid}-message`,
    ]
      .filter(Boolean)
      .join(" ") || undefined}
    tabindex="-1"
    class="-ms-2 flex w-fit items-center outline-none"
    onmouseleave={() => (hovered = null)}
  >
    {#each [1, 2, 3, 4, 5] as star (star)}
      <div
        role="presentation"
        class="relative"
        onmouseenter={() => (hovered = star)}
      >
        <input
          type="radio"
          name="rating"
          value={star}
          bind:group={value}
          class="peer sr-only"
          id="{uid}-star-{star}"
          aria-label={m.products_reviews_stars({ rating: star })}
        />
        <label
          for="{uid}-star-{star}"
          class="flex size-11 cursor-pointer items-center justify-center rounded-full peer-focus-visible:outline-2 peer-focus-visible:outline-focus"
        >
          <StarIcon
            stroke-width="1.5"
            class={cn(
              "size-7 transition-colors duration-100",
              shown >= star
                ? "text-rating-edge *:fill-rating"
                : "text-muted-foreground",
            )}
          />
        </label>
      </div>
    {/each}
  </div>
  {#if description}
    <p id="{uid}-description" class="text-sm text-muted-foreground">
      {description}
    </p>
  {/if}
  {#if error}
    <p id="{uid}-message" class="text-sm text-destructive">{error}</p>
  {/if}
</div>
