<script lang="ts">
  import { untrack, type ComponentProps } from "svelte";
  import { toDay, type ReviewRow } from "#lib/admin/reviews.ts";
  import FormItem from "#lib/components/forms/form-item.svelte";
  import GovernorateSelect from "#lib/components/reviews/governorate-select.svelte";
  import PhotoPicker, {
    type ReviewPhoto,
  } from "#lib/components/reviews/photo-picker.svelte";
  import StarInput from "#lib/components/reviews/star-input.svelte";
  import { Checkbox } from "#lib/components/ui/checkbox/index.ts";
  import { Input } from "#lib/components/ui/input/index.ts";
  import { Label } from "#lib/components/ui/label/index.ts";
  import { Textarea } from "#lib/components/ui/textarea/index.ts";
  import { REVIEW_LIMITS } from "#lib/reviews/review.ts";
  import type {
    AddReviewInput,
    ReviewDetails,
  } from "#lib/schemas/entities/reviews.ts";
  import ReviewDetailsForm from "./review-details-form.svelte";

  type Written = Pick<
    AddReviewInput,
    "rating" | "comment" | "name" | "governorate" | "sentOn"
  >;

  /** What a customer sent in a chat, or the `review` to edit: the order's details with the review itself. */
  let {
    formId,
    pickProduct,
    initial,
    review,
    reading = $bindable(false),
    onSubmit,
  }: Omit<
    ComponentProps<typeof ReviewDetailsForm>,
    "children" | "invalid" | "onSubmit"
  > & {
    review?: ReviewRow;
    /** true while photos are being shrunk, when the form shouldn't be sent */
    reading?: boolean;
    onSubmit: (
      review: ReviewDetails & Written,
      productId: number,
      photos: ReviewPhoto[],
    ) => void;
  } = $props();

  const today = toDay(new Date());
  const values = $state(
    untrack(() => ({
      rating: review?.rating ?? 0,
      comment: review?.comment ?? "",
      name: review?.name ?? "",
      governorate: review?.governorate ?? "",
      sentOn: review?.submittedAt ? toDay(review.submittedAt) : today,
    })),
  );
  let consent = $state(untrack(() => !!review));
  let photos = $state.raw<ReviewPhoto[]>(
    untrack(() => review?.photos.map((url) => ({ url })) ?? []),
  );

  const missing = $derived({
    rating: values.rating ? undefined : "Choose the stars they gave",
    comment: values.comment.trim() ? undefined : "Enter what they wrote",
    name: values.name.trim() ? undefined : "Enter their first name",
    governorate: values.governorate ? undefined : "Choose their governorate",
    sentOn: values.sentOn ? undefined : "Enter the day they sent it",
    consent: consent ? undefined : "Ask them first, then tick this box",
  });
</script>

<ReviewDetailsForm
  {formId}
  {pickProduct}
  {initial}
  invalid={Object.values(missing).some(Boolean)}
  onSubmit={(details, productId) =>
    onSubmit(
      {
        ...details,
        ...values,
        governorate: values.governorate as Written["governorate"],
      },
      productId,
      photos,
    )}
>
  {#snippet children({ tried })}
    {@const errors: Partial<typeof missing> = tried ? missing : {}}
    <StarInput
      bind:value={values.rating}
      error={errors.rating}
      description={review
        ? undefined
        : "The stars the customer gave. If they didn't say, ask them."}
    />

    <FormItem id="{formId}-comment" label="Review" error={errors.comment}>
      {#snippet children(control)}
        <Textarea
          {...control}
          dir="auto"
          aria-required="true"
          maxlength={REVIEW_LIMITS.comment}
          class="min-h-32"
          bind:value={values.comment}
        />
      {/snippet}
    </FormItem>

    <div class="grid gap-4 sm:grid-cols-2">
      <FormItem
        id="{formId}-name"
        label="First name"
        error={errors.name}
        class="content-start"
      >
        {#snippet children(control)}
          <Input
            {...control}
            dir="auto"
            aria-required="true"
            autocomplete="off"
            maxlength={REVIEW_LIMITS.name}
            bind:value={values.name}
          />
        {/snippet}
      </FormItem>
      <FormItem
        id="{formId}-sent"
        label="Sent on"
        error={errors.sentOn}
        class="content-start"
      >
        {#snippet children(control)}
          <Input
            {...control}
            type="date"
            aria-required="true"
            max={today}
            bind:value={values.sentOn}
          />
        {/snippet}
      </FormItem>
      <FormItem
        id="{formId}-governorate"
        label="Governorate"
        error={errors.governorate}
        class="sm:col-span-2"
      >
        {#snippet children(control)}
          <GovernorateSelect {...control} bind:value={values.governorate} />
        {/snippet}
      </FormItem>
    </div>

    <PhotoPicker bind:photos bind:reading />

    {#if !review}
      <div class="grid gap-2">
        <div class="flex items-start gap-3">
          <Checkbox
            id="{formId}-consent"
            bind:checked={consent}
            aria-required="true"
            aria-invalid={!!errors.consent}
            aria-describedby={errors.consent
              ? `${formId}-consent-message`
              : undefined}
            class="mt-0.5"
          />
          <Label
            for="{formId}-consent"
            class="leading-normal font-normal text-pretty"
          >
            The customer agreed to show this review, their first name,
            governorate and photos on the store.
          </Label>
        </div>
        {#if errors.consent}
          <p id="{formId}-consent-message" class="text-sm text-destructive">
            {errors.consent}
          </p>
        {/if}
      </div>
    {/if}
  {/snippet}
</ReviewDetailsForm>
