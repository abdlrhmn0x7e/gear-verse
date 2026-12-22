<script lang="ts">
  import { tick } from "svelte";
  import SendIcon from "~icons/lucide/send";
  import { enhance, type SubmitFunction } from "$app/forms";
  import FormItem from "#lib/components/forms/form-item.svelte";
  import Spinner from "#lib/components/spinner.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { Checkbox } from "#lib/components/ui/checkbox/index.ts";
  import { Input } from "#lib/components/ui/input/index.ts";
  import { Label } from "#lib/components/ui/label/index.ts";
  import { Textarea } from "#lib/components/ui/textarea/index.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { REVIEW_LIMITS } from "#lib/reviews/review.ts";
  import GovernorateSelect from "./governorate-select.svelte";
  import PhotoPicker, { type ReviewPhoto } from "./photo-picker.svelte";
  import StarInput from "./star-input.svelte";

  /** The buyer's review form. It posts to the page's own action, which checks everything again. */
  let { onSent }: { onSent: (comment: string) => void } = $props();

  const uid = $props.id();
  let rating = $state(0);
  let comment = $state("");
  let name = $state("");
  let governorate = $state("");
  let consent = $state(false);
  let photos = $state.raw<ReviewPhoto[]>([]);
  let reading = $state(false);

  // each field explains itself once the buyer has tried to send
  let tried = $state(false);
  const errors = $derived({
    rating: tried && !rating ? m.products_reviews_ratingRequired() : undefined,
    comment:
      tried && !comment.trim()
        ? m.products_reviews_commentRequired()
        : undefined,
    name:
      tried && !name.trim()
        ? m.products_reviews_form_nameRequired()
        : undefined,
    governorate:
      tried && !governorate
        ? m.checkout_addressForm_errors_governorateRequired()
        : undefined,
    consent:
      tried && !consent ? m.products_reviews_form_consentRequired() : undefined,
  });

  let pending = $state(false);
  let failure = $state<string>();
  const FAILURES: Record<string, () => string> = {
    tooMany: m.products_reviews_form_tooMany,
    photos: m.products_reviews_form_photosUnusable,
  };

  const send: SubmitFunction = async ({ formData, formElement, cancel }) => {
    tried = true;
    if (Object.values(errors).some(Boolean)) {
      cancel();
      await tick();
      formElement.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      return;
    }
    for (const { blob } of photos) {
      if (blob) formData.append("photos", blob, "photo.jpg");
    }
    failure = undefined;
    pending = true;

    return async ({ result, update }) => {
      // anything but success keeps the form as typed, a lost connection included
      if (result.type === "success") {
        await update({ reset: false });
        onSent(comment.trim());
      } else {
        const reason =
          result.type === "failure" ? String(result.data?.error) : "";
        failure = (FAILURES[reason] ?? m.products_reviews_form_failed)();
      }
      pending = false;
    };
  };
</script>

<form
  method="POST"
  enctype="multipart/form-data"
  novalidate
  use:enhance={send}
  class="space-y-6 rounded-3xl bg-card p-6 md:p-8"
>
  <StarInput bind:value={rating} error={errors.rating} />

  <FormItem
    id="{uid}-comment"
    label={m.products_reviews_yourReview()}
    error={errors.comment}
  >
    {#snippet children(control)}
      <Textarea
        {...control}
        name="comment"
        dir="auto"
        required
        maxlength={REVIEW_LIMITS.comment}
        placeholder={m.products_reviews_placeholder()}
        class="min-h-32"
        bind:value={comment}
      />
    {/snippet}
  </FormItem>

  <div class="grid gap-6 sm:grid-cols-2">
    <FormItem
      id="{uid}-name"
      label={m.products_reviews_form_name()}
      error={errors.name}
      class="content-start"
    >
      {#snippet children(control)}
        <Input
          {...control}
          name="name"
          dir="auto"
          required
          autocomplete="given-name"
          maxlength={REVIEW_LIMITS.name}
          bind:value={name}
        />
      {/snippet}
    </FormItem>

    <FormItem
      id="{uid}-governorate"
      label={m.checkout_addressForm_governorate()}
      error={errors.governorate}
      class="content-start"
    >
      {#snippet children(control)}
        <GovernorateSelect {...control} bind:value={governorate} />
      {/snippet}
    </FormItem>
  </div>

  <PhotoPicker bind:photos bind:reading />

  <div class="grid gap-2">
    <div class="flex items-start gap-3">
      <Checkbox
        id="{uid}-consent"
        name="consent"
        bind:checked={consent}
        aria-required="true"
        aria-invalid={!!errors.consent}
        aria-describedby={errors.consent ? `${uid}-consent-message` : undefined}
        class="mt-0.5"
      />
      <Label for="{uid}-consent" class="leading-normal font-normal text-pretty">
        {m.products_reviews_form_consent()}
      </Label>
    </div>
    {#if errors.consent}
      <p id="{uid}-consent-message" class="text-sm text-destructive">
        {errors.consent}
      </p>
    {/if}
  </div>

  {#if failure}
    <p role="alert" class="text-sm text-destructive">{failure}</p>
  {/if}
  <Button
    type="submit"
    size="lg"
    class="w-full sm:w-auto"
    disabled={pending || reading}
  >
    {#if pending}
      <Spinner data-icon="inline-start" />
    {:else}
      <SendIcon data-icon="inline-start" class="rtl:-scale-x-100" />
    {/if}
    {m.products_reviews_form_send()}
  </Button>
</form>
