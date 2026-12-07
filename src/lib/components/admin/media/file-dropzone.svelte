<script lang="ts">
  import ImagesIcon from "~icons/lucide/images";
  import XIcon from "~icons/lucide/x";
  import StoreImage from "#lib/components/store-image.svelte";
  import {
    Button,
    type ButtonVariant,
  } from "#lib/components/ui/button/index.ts";
  import Dropzone from "./dropzone.svelte";
  import MediaDialog from "./media-dialog.svelte";
  import {
    getMediaStore,
    hasMediaStore,
    MediaStore,
    setMediaStore,
    type SelectedMedia,
  } from "./media-store.svelte.ts";
  import { createUploadMutation } from "./upload-mutation.svelte.ts";

  let {
    onChange,
    showFiles = false,
    uploadButtonVariant = "default",
    class: className,
  }: {
    /**
     * As in the legacy form: the media just uploaded, the media picked in the
     * dialog, or after a removal, the media left.
     */
    onChange?: (media: SelectedMedia[]) => void;
    /** Thumbnails of the picked media under the dropzone, each with a remove button. */
    showFiles?: boolean;
    uploadButtonVariant?: ButtonVariant;
    class?: string;
  } = $props();

  const store = hasMediaStore()
    ? getMediaStore()
    : setMediaStore(new MediaStore());
  const upload = createUploadMutation();

  function uploadPicked(files: File[]) {
    upload.mutation.mutate(files, {
      onSuccess: (data) => {
        const uploaded = data.map(({ id, url }) => ({ mediaId: id, url }));
        store.add(uploaded);
        onChange?.(uploaded);
      },
    });
  }

  function remove(mediaId: number) {
    store.remove(mediaId);
    onChange?.(store.selected);
  }
</script>

<div class="space-y-4">
  <Dropzone
    class={className}
    onFiles={uploadPicked}
    multiple={store.maxFiles !== 1}
    disabled={store.full}
    uploading={upload.mutation.isPending}
    progress={upload.progress}
    {uploadButtonVariant}
  >
    {#snippet actions()}
      <MediaDialog onSelect={onChange}>
        {#snippet trigger({ props })}
          <Button variant="outline" size="sm" {...props}>
            <ImagesIcon data-icon="inline-start" />
            Select existing
          </Button>
        {/snippet}
      </MediaDialog>
    {/snippet}
  </Dropzone>

  {#if showFiles}
    <div class="flex flex-wrap gap-2">
      {#each store.selected as media, index (`${media.mediaId}-${index}`)}
        <div class="relative">
          <div class="size-16 overflow-hidden rounded-sm border bg-white">
            <StoreImage
              src={media.url}
              alt={media.url}
              width={64}
              height={64}
              class="size-full object-cover"
            />
          </div>
          <button
            type="button"
            aria-label="Remove image"
            class="absolute -top-1 -right-1 flex size-5 cursor-pointer items-center justify-center rounded-full border bg-muted [&>svg]:size-3"
            onclick={() => remove(media.mediaId)}
          >
            <XIcon />
          </button>
        </div>
      {/each}
    </div>
  {/if}
</div>
