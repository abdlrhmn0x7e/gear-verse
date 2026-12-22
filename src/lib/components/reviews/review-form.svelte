<script lang="ts">
  import { onDestroy, onMount, tick } from "svelte";
  import ImagePlusIcon from "~icons/lucide/image-plus";
  import SendIcon from "~icons/lucide/send";
  import StarIcon from "~icons/lucide/star";
  import XIcon from "~icons/lucide/x";
  import { enhance, type SubmitFunction } from "$app/forms";
  import { GOVERNORATES } from "#lib/checkout/governorates.ts";
  import FormItem from "#lib/components/forms/form-item.svelte";
  import Spinner from "#lib/components/spinner.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { Checkbox } from "#lib/components/ui/checkbox/index.ts";
  import { Input } from "#lib/components/ui/input/index.ts";
  import { Label } from "#lib/components/ui/label/index.ts";
  import * as Select from "#lib/components/ui/select/index.ts";
  import { Textarea } from "#lib/components/ui/textarea/index.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { getLocale } from "#lib/paraglide/runtime.js";
  import { REVIEW_LIMITS, REVIEW_PHOTO_TYPES } from "#lib/reviews/review.ts";
  import { shrinkPhoto } from "#lib/reviews/shrink-photo.ts";
  import type { AddressGovernoratesEnum } from "#lib/schemas/entities/address.ts";
  import { cn } from "#lib/utils/cn.ts";

  /** The buyer's review form. It posts to the page's own action, which checks everything again. */
  let { onSent }: { onSent: () => void } = $props();

  const uid = $props.id();
  const governorates = Object.entries(GOVERNORATES)
    .map(([value, label]) => ({ value, label: label() }))
    .sort((a, b) => a.label.localeCompare(b.label, getLocale()));

  let rating = $state(0);
  let hoveredRating = $state<number | null>(null);
  const shownRating = $derived(hoveredRating ?? rating);
  let comment = $state("");
  let name = $state("");
  let governorate = $state("");
  let consent = $state(false);
  let photos = $state.raw<{ blob: Blob; url: string }[]>([]);
  let photoError = $state<string>();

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

  // before hydration a picked photo would be sent as it is, with the place it was taken still in the file
  let ready = $state(false);
  onMount(() => {
    ready = true;
  });

  let fileInput = $state<HTMLInputElement>();
  let reading = $state(false);

  async function addPhotos(files: File[]) {
    photoError = undefined;
    reading = true;
    for (const file of files) {
      if (photos.length >= REVIEW_LIMITS.photos) {
        photoError = m.products_reviews_form_photosTooMany();
        break;
      }
      if (
        !REVIEW_PHOTO_TYPES.includes(file.type) ||
        file.size > REVIEW_LIMITS.photoBytes
      ) {
        photoError = m.products_reviews_form_photosUnusable();
        continue;
      }
      try {
        const blob = await shrinkPhoto(file);
        photos = [...photos, { blob, url: URL.createObjectURL(blob) }];
      } catch {
        photoError = m.products_reviews_form_photosUnusable();
      }
    }
    reading = false;
  }

  function removePhoto(url: string) {
    URL.revokeObjectURL(url);
    photos = photos.filter((photo) => photo.url !== url);
    photoError = undefined;
  }

  onDestroy(() => photos.forEach(({ url }) => URL.revokeObjectURL(url)));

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
    for (const { blob } of photos) formData.append("photos", blob, "photo.jpg");
    failure = undefined;
    pending = true;

    return async ({ result, update }) => {
      // anything but success keeps the form as typed, a lost connection included
      if (result.type === "success") {
        await update({ reset: false });
        onSent();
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
  <div class="grid gap-2">
    <p id="{uid}-rating" class="text-sm font-medium">
      {m.products_reviews_rating()}
    </p>
    <div
      role="radiogroup"
      aria-required="true"
      aria-invalid={!!errors.rating}
      aria-labelledby="{uid}-rating"
      aria-describedby={errors.rating ? `${uid}-rating-message` : undefined}
      tabindex="-1"
      class="-ms-2 flex w-fit items-center outline-none"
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
            name="rating"
            value={star}
            bind:group={rating}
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
                shownRating >= star
                  ? "text-rating-edge *:fill-rating"
                  : "text-muted-foreground",
              )}
            />
          </label>
        </div>
      {/each}
    </div>
    {#if errors.rating}
      <p id="{uid}-rating-message" class="text-sm text-destructive">
        {errors.rating}
      </p>
    {/if}
  </div>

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
        <Select.Root
          type="single"
          name="governorate"
          items={governorates}
          bind:value={governorate}
        >
          <Select.Trigger
            {...control}
            class="w-full pointer-coarse:data-[size=default]:h-11"
            data-placeholder={governorate ? undefined : ""}
          >
            {governorate
              ? GOVERNORATES[governorate as AddressGovernoratesEnum]()
              : m.checkout_addressForm_governoratePlaceholder()}
          </Select.Trigger>
          <Select.Content>
            {#each governorates as option (option.value)}
              <Select.Item value={option.value} label={option.label} />
            {/each}
          </Select.Content>
        </Select.Root>
      {/snippet}
    </FormItem>
  </div>

  <div class="grid gap-2" role="group" aria-labelledby="{uid}-photos">
    <p id="{uid}-photos" class="text-sm font-medium">
      {m.products_reviews_form_photos()}
    </p>
    <div class="flex flex-wrap items-center gap-3">
      {#each photos as photo, index (photo.url)}
        <div class="relative size-20">
          <img
            src={photo.url}
            alt={m.products_reviews_form_photoPreview({ number: index + 1 })}
            class="size-full rounded-xl object-cover"
          />
          <Button
            variant="secondary"
            size="icon-xs"
            class="absolute -end-2 -top-2 after:absolute after:-inset-2"
            aria-label={m.products_reviews_form_removePhoto({
              number: index + 1,
            })}
            onclick={() => removePhoto(photo.url)}
          >
            <XIcon />
          </Button>
        </div>
      {/each}
      {#if photos.length < REVIEW_LIMITS.photos}
        <Button
          variant="outline"
          disabled={!ready || reading}
          aria-describedby="{uid}-photos-hint"
          onclick={() => fileInput?.click()}
        >
          {#if reading}
            <Spinner data-icon="inline-start" />
          {:else}
            <ImagePlusIcon data-icon="inline-start" />
          {/if}
          {m.products_reviews_form_addPhotos()}
        </Button>
      {/if}
    </div>
    <!-- no name: the shrunk copies are sent, never the files as picked -->
    <input
      bind:this={fileInput}
      type="file"
      multiple
      accept={REVIEW_PHOTO_TYPES.join(",")}
      hidden
      onchange={(event) => {
        const files = [...(event.currentTarget.files ?? [])];
        event.currentTarget.value = "";
        void addPhotos(files);
      }}
    />
    <p id="{uid}-photos-hint" class="text-sm text-muted-foreground">
      {m.products_reviews_form_photosHint()}
    </p>
    {#if photoError}
      <p role="alert" class="text-sm text-destructive">{photoError}</p>
    {/if}
  </div>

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
