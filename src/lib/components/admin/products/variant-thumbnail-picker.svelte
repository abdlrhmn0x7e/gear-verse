<script lang="ts">
  import ImagePlusIcon from "~icons/lucide/image-plus";
  import {
    MediaDialog,
    MediaStore,
    setMediaStore,
    type SelectedMedia,
  } from "#lib/components/admin/media/index.ts";
  import StoreImage from "#lib/components/store-image.svelte";
  import { cn } from "#lib/utils/cn.ts";

  /** A variant's thumbnail as a square button that opens the media library to pick one. */
  let {
    url,
    invalid = false,
    onSelect,
  }: {
    /** The picked thumbnail's URL; empty for none. */
    url: string;
    invalid?: boolean;
    onSelect: (media: SelectedMedia) => void;
  } = $props();

  setMediaStore(new MediaStore({ maxFiles: 1 }));
</script>

<MediaDialog onSelect={(media) => media[0] && onSelect(media[0])}>
  {#snippet trigger({ props })}
    <button
      {...props}
      type="button"
      aria-label="Choose variant thumbnail"
      data-invalid={invalid}
      class={cn(
        "group flex size-12 shrink-0 cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-md border border-dashed transition-[opacity,background-color] hover:bg-muted hover:opacity-80",
        invalid && "border-destructive",
      )}
    >
      {#if url}
        <StoreImage
          src={url}
          alt="Thumbnail"
          width={96}
          height={96}
          class="size-full bg-white object-cover"
        />
      {:else}
        <ImagePlusIcon class="size-4 group-hover:text-foreground" />
      {/if}
    </button>
  {/snippet}
</MediaDialog>
