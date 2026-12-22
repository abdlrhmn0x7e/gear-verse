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
  let rating = $state(defaultValues?.rating ?? 0);
  // svelte-ignore state_referenced_locally
  let comment = $state(defaultValues?.comment ?? "");
  let hoveredRating = $state<number | null>(null);
  let ratingMissing = $state(false);
  let commentMissing = $state(false);
  const shown = $derived(hoveredRating ?? rating);

  function submit() {
    commentMissing = !comment.trim();
    ratingMissing = !rating;
    if (commentMissing || ratingMissing) return;
    // the text stays until the save succeeds and closes the dialog, so a failed one loses nothing
    onSubmit({ rating, comment });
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
      aria-invalid={commentMissing ? true : undefined}
      aria-describedby={commentMissing ? `${formId}-comment-error` : undefined}
      class="flex field-sizing-content min-h-20 w-full resize-none bg-transparent px-5 pt-4 pb-2 text-base outline-none placeholder:text-muted-foreground md:text-sm"
      placeholder={m.products_reviews_placeholder()}
      bind:value={comment}
      onkeydown={(event) => {
        if (event.key === "Enter" && !event.shiftKey) {
          event.preventDefault();
          submit();
        }
      }}></textarea>
    {#if commentMissing}
      <p
        id="{formId}-comment-error"
        role="alert"
        class="px-5 pb-1 text-sm text-destructive"
      >
        {m.products_reviews_commentRequired()}
      </p>
    {/if}

    <div class="px-3.5 pb-3.5">
      <div
        role="radiogroup"
        aria-required="true"
        aria-invalid={ratingMissing && !rating}
        aria-describedby={ratingMissing && !rating
          ? `${formId}-rating-error`
          : undefined}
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
                    ? "text-rating-edge *:fill-rating"
                    : "text-muted-foreground",
                )}
              />
            </label>
          </div>
        {/each}
      </div>
      {#if ratingMissing && !rating}
        <p
          id="{formId}-rating-error"
          role="alert"
          class="px-2 pb-2 text-sm text-destructive"
        >
          {m.products_reviews_ratingRequired()}
        </p>
      {/if}
    </div>
  </div>
</form>
