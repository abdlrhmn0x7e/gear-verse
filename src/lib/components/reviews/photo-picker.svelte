<script lang="ts" module>
  /** A picked photo, already shrunk, with a URL to preview it. One that is already saved has only its URL. */
  export type ReviewPhoto = { blob?: Blob; url: string };
</script>

<script lang="ts">
  import { onDestroy, onMount } from "svelte";
  import ImagePlusIcon from "~icons/lucide/image-plus";
  import XIcon from "~icons/lucide/x";
  import Spinner from "#lib/components/spinner.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { REVIEW_LIMITS, REVIEW_PHOTO_TYPES } from "#lib/reviews/review.ts";
  import { shrinkPhoto } from "#lib/reviews/shrink-photo.ts";

  /** Picks a review's photos and shrinks them. The form around it sends the blobs. */
  let {
    photos = $bindable([]),
    reading = $bindable(false),
  }: {
    /** keep it in `$state.raw` */
    photos?: ReviewPhoto[];
    /** true while photos are being shrunk, when the form shouldn't be sent */
    reading?: boolean;
  } = $props();

  const uid = $props.id();
  let error = $state<string>();
  let fileInput = $state<HTMLInputElement>();

  // before hydration a picked photo would be sent as it is, with the place it was taken still in the file
  let ready = $state(false);
  onMount(() => {
    ready = true;
  });

  async function addPhotos(files: File[]) {
    error = undefined;
    reading = true;
    for (const file of files) {
      if (photos.length >= REVIEW_LIMITS.photos) {
        error = m.products_reviews_form_photosTooMany();
        break;
      }
      if (
        !REVIEW_PHOTO_TYPES.includes(file.type) ||
        file.size > REVIEW_LIMITS.photoBytes
      ) {
        error = m.products_reviews_form_photosUnusable();
        continue;
      }
      try {
        const blob = await shrinkPhoto(file);
        photos = [...photos, { blob, url: URL.createObjectURL(blob) }];
      } catch {
        error = m.products_reviews_form_photosUnusable();
      }
    }
    reading = false;
  }

  function removePhoto(url: string) {
    URL.revokeObjectURL(url);
    photos = photos.filter((photo) => photo.url !== url);
    error = undefined;
  }

  onDestroy(() => photos.forEach(({ url }) => URL.revokeObjectURL(url)));
</script>

<div class="grid gap-2" role="group" aria-labelledby="{uid}-label">
  <p id="{uid}-label" class="text-sm font-medium">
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
        aria-describedby="{uid}-hint"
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
  <p id="{uid}-hint" class="text-sm text-muted-foreground">
    {m.products_reviews_form_photosHint()}
  </p>
  {#if error}
    <p role="alert" class="text-sm text-destructive">{error}</p>
  {/if}
</div>
