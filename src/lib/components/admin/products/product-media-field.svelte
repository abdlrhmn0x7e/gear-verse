<script lang="ts">
  import ImageIcon from "~icons/lucide/image";
  import PlusIcon from "~icons/lucide/plus";
  import Trash2Icon from "~icons/lucide/trash-2";
  import { SvelteSet } from "svelte/reactivity";
  import {
    FileDropzone,
    MediaDialog,
    MediaStore,
    setMediaStore,
    type SelectedMedia,
  } from "#lib/components/admin/media/index.ts";
  import { Sortable } from "#lib/components/admin/sortable/index.ts";
  import StoreImage from "#lib/components/store-image.svelte";
  import { Badge } from "#lib/components/ui/badge/index.ts";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { Checkbox } from "#lib/components/ui/checkbox/index.ts";
  import * as Field from "#lib/components/ui/field/index.ts";
  import { Label } from "#lib/components/ui/label/index.ts";

  /**
   * The product's media, in order; the first is the thumbnail. Empty, it is a dropzone; with media, a grid to drag into
   * order, tick and delete, or add to from the library.
   */
  let {
    media = $bindable(),
    error,
  }: {
    media: SelectedMedia[];
    /** The form's message for the media, or for one of them. */
    error?: string;
  } = $props();

  // the form owns the media and their order; the store only backs the picker, so it is seeded each time it opens
  const store = setMediaStore(new MediaStore({ selected: media }));
  const checked = new SvelteSet<number>();
  let picking = $state(false);

  function commit(next: SelectedMedia[]) {
    media = next;
    store.set(next);
    // media only come and go through here, so their ticks go with them
    for (const id of checked) {
      if (!next.some((m) => m.mediaId === id)) checked.delete(id);
    }
  }

  // media still picked keep their places, new picks go on the end
  function picked(selection: SelectedMedia[]) {
    const pickedIds = new Set(selection.map((m) => m.mediaId));
    const kept = media.filter((m) => pickedIds.has(m.mediaId));
    const keptIds = new Set(kept.map((m) => m.mediaId));
    const added = selection
      .filter((m) => !keptIds.has(m.mediaId))
      .map(({ mediaId, url }) => ({ mediaId, url }));
    commit([...kept, ...added]);
  }
</script>

{#if media.length === 0}
  <Field.Field class="gap-2" data-invalid={!!error}>
    <Field.Label>Media</Field.Label>
    <FileDropzone
      uploadButtonVariant="outline"
      onChange={(added) => (media = [...added.map(({ mediaId, url }) => ({ mediaId, url })), ...media])}
    />
    <Field.Error errors={[{ message: error }]} />
  </Field.Field>
{:else}
  <div class="space-y-2">
    {#if checked.size > 0}
      <div class="flex h-9 items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <Checkbox
            id="select-all-media"
            checked={checked.size === media.length}
            indeterminate={checked.size < media.length}
            onCheckedChange={(on) => {
              checked.clear();
              if (on) for (const m of media) checked.add(m.mediaId);
            }}
          />
          <Label for="select-all-media">{checked.size} selected</Label>
        </div>
        <Button
          variant="destructive"
          size="sm"
          type="button"
          onclick={() => commit(media.filter((m) => !checked.has(m.mediaId)))}
        >
          <Trash2Icon data-icon="inline-start" />
          Delete selected
        </Button>
      </div>
    {:else}
      <Label class="h-9">Media</Label>
    {/if}

    <div class="relative flex flex-wrap gap-2">
      <Sortable
        bind:items={media}
        getKey={(m) => m.mediaId}
        getLabel={(m) => `Media ${m.mediaId}`}
        orientation="grid"
        aria-label="Product media"
        class="contents"
        itemClass="group relative size-32 rounded-lg"
      >
        {#snippet item(m, { index, dragging })}
          <div
            class="pointer-events-none size-32 overflow-hidden rounded-md border bg-white transition-opacity duration-150 select-none {dragging
              ? 'opacity-20'
              : ''}"
          >
            <StoreImage
              src={m.url}
              alt="Selected Media {m.mediaId}"
              width={256}
              height={256}
              class="size-full object-cover"
            />
          </div>
          <Checkbox
            aria-label="Select media {m.mediaId}"
            class="absolute top-2 left-2 z-10 opacity-0 transition-opacity group-hover:opacity-100 data-checked:opacity-100"
            checked={checked.has(m.mediaId)}
            onCheckedChange={(on) =>
              on ? checked.add(m.mediaId) : checked.delete(m.mediaId)}
            onpointerdown={(event: PointerEvent) => event.stopPropagation()}
          />
          {#if index === 0}
            <Badge class="absolute top-24 left-6 z-10">
              <ImageIcon />
              Thumbnail
            </Badge>
          {/if}
        {/snippet}
      </Sortable>

      <MediaDialog
        bind:open={
          () => picking,
          (open) => {
            if (open) store.set(media);
            picking = open;
          }
        }
        onSelect={picked}
      >
        {#snippet trigger({ props })}
          <button
            {...props}
            type="button"
            aria-label="Add media"
            class="flex size-32 cursor-pointer items-center justify-center rounded-lg border border-dashed p-2 transition-colors hover:bg-muted"
          >
            <PlusIcon />
          </button>
        {/snippet}
      </MediaDialog>
    </div>

    <p class="text-sm text-muted-foreground">
      The first media will be used as the main image.
    </p>

    <!-- an error inside one media is about data the admin can't edit -->
    {#if error}
      <p class="text-sm text-destructive">{error}</p>
    {/if}
  </div>
{/if}
