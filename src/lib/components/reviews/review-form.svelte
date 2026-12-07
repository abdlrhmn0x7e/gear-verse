<script lang="ts" module>
  export type ReviewFormValues = { rating: number; comment: string };
</script>

<script lang="ts">
  import StarIcon from "~icons/lucide/star";
  import { m } from "#lib/paraglide/messages.js";
  import { cn } from "#lib/utils/cn.ts";

  let {
    id,
    onSubmit,
    defaultValues,
  }: {
    /** set when editing, so each review's form has its own id */
    id?: number;
    onSubmit: (values: ReviewFormValues) => void;
    defaultValues?: ReviewFormValues;
  } = $props();

  const formId = $derived(id ? `review-form-${id}` : "review-form");
  // svelte-ignore state_referenced_locally
  let rating = $state(defaultValues?.rating ?? 5);
  // svelte-ignore state_referenced_locally
  let comment = $state(defaultValues?.comment ?? "");
  let hoveredRating = $state<number | null>(null);
  let errors = $state<{ rating?: string; comment?: string }>({});
  const shown = $derived(hoveredRating ?? rating);

  function submit() {
    errors = {
      ...(!(rating >= 1 && rating <= 5) && { rating: "Rating is required" }),
      ...(!comment.trim() && { comment: "Comment is required" }),
    };
    if (errors.rating || errors.comment) return;
    onSubmit({ rating, comment });
    if (!defaultValues) comment = "";
  }
</script>

<form
  id={formId}
  onsubmit={(event) => {
    event.preventDefault();
    submit();
  }}
>
  <div class="surface-control flex flex-col rounded-[24px] surface-field">
    <textarea
      aria-label={m.products_reviews_yourReview()}
      aria-invalid={errors.comment ? true : undefined}
      aria-describedby={errors.comment ? `${formId}-comment-error` : undefined}
      class="flex field-sizing-content min-h-20 w-full resize-none bg-transparent px-5 pt-4 pb-2 text-base outline-none placeholder:text-muted-foreground md:text-sm"
      placeholder={m.products_reviews_placeholder()}
      bind:value={comment}
      onkeydown={(event) => {
        if (event.key === "Enter" && !event.shiftKey) {
          event.preventDefault();
          submit();
        }
      }}></textarea>
    {#if errors.comment}
      <p id="{formId}-comment-error" class="px-5 pb-1 text-sm text-destructive">
        {errors.comment}
      </p>
    {/if}

    <div class="px-3.5 pb-3.5">
      <div
        role="radiogroup"
        aria-label={m.products_reviews_rating()}
        tabindex="-1"
        class="flex items-center"
        onmouseleave={() => (hoveredRating = null)}
      >
        {#each [1, 2, 3, 4, 5] as star (star)}
          <div
            role="presentation"
            class="relative"
            onmouseenter={() => (hoveredRating = star)}
          >
            <input
              type="radio"
              value={star}
              bind:group={rating}
              class="peer sr-only"
              id="{formId}-star-{star}"
              name="rating"
              aria-label={m.products_reviews_stars({ rating: star })}
            />
            <label
              for="{formId}-star-{star}"
              class="flex cursor-pointer items-center justify-center rounded-full p-1.5 peer-focus-visible:outline-2 peer-focus-visible:outline-focus"
            >
              <StarIcon
                stroke-width="1.5"
                class={cn(
                  "size-5 transition-colors duration-100 select-none",
                  shown >= star
                    ? "fill-rating text-rating-edge"
                    : "text-muted-foreground",
                )}
              />
            </label>
          </div>
        {/each}
      </div>
      {#if errors.rating}
        <p class="text-sm text-destructive">{errors.rating}</p>
      {/if}
    </div>
  </div>
</form>
