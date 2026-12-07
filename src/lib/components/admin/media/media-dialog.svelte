<script lang="ts">
  import type { Snippet } from "svelte";
  import CheckIcon from "~icons/lucide/check";
  import ImageIcon from "~icons/lucide/image";
  import LayoutGridIcon from "~icons/lucide/layout-grid";
  import ListIcon from "~icons/lucide/list";
  import SearchIcon from "~icons/lucide/search";
  import XIcon from "~icons/lucide/x";
  import StoreImage from "#lib/components/store-image.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as Dialog from "#lib/components/ui/dialog/index.ts";
  import * as InputGroup from "#lib/components/ui/input-group/index.ts";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import * as ToggleGroup from "#lib/components/ui/toggle-group/index.ts";
  import * as Tooltip from "#lib/components/ui/tooltip/index.ts";
  import Dropzone from "./dropzone.svelte";
  import MediaGallery from "./media-gallery.svelte";
  import {
    getMediaStore,
    hasMediaStore,
    MediaStore,
    setMediaStore,
    type SelectedMedia,
  } from "./media-store.svelte.ts";
  import { createUploadMutation } from "./upload-mutation.svelte.ts";

  let {
    open = $bindable(false),
    onSelect,
    tooltip,
    trigger,
  }: {
    open?: boolean;
    /** Hears the selection when the admin presses Done. */
    onSelect?: (media: SelectedMedia[]) => void;
    /** Labels the trigger in a tooltip. */
    tooltip?: string;
    /** The trigger: spread `props` on a button. */
    trigger?: Snippet<[{ props: Record<string, unknown> }]>;
  } = $props();

  // under a form's store, the dialog shares its picks; on its own, it keeps its own
  const store = hasMediaStore()
    ? getMediaStore()
    : setMediaStore(new MediaStore());

  let search = $state("");
  let debouncedSearch = $state("");
  let view = $state<"list" | "grid">("list");

  $effect(() => {
    const next = search;
    const timer = setTimeout(() => (debouncedSearch = next), 500);
    return () => clearTimeout(timer);
  });

  const upload = createUploadMutation();

  function uploadPicked(files: File[]) {
    upload.mutation.mutate(files, {
      onSuccess: (media) =>
        store.add(media.map(({ id, url }) => ({ mediaId: id, url }))),
    });
  }

  function done() {
    if (store.selected.length === 0) {
      toast.error("Please select at least one media");
      return;
    }
    onSelect?.(store.selected);
    open = false;
  }
</script>

<Dialog.Root bind:open>
  {#if trigger}
    <Dialog.Trigger>
      {#snippet child({ props: dialogProps })}
        {#if tooltip}
          <Tooltip.Root>
            <Tooltip.Trigger {...dialogProps}>
              {#snippet child({ props })}
                {@render trigger({ props })}
              {/snippet}
            </Tooltip.Trigger>
            <Tooltip.Content>{tooltip}</Tooltip.Content>
          </Tooltip.Root>
        {:else}
          {@render trigger({ props: dialogProps })}
        {/if}
      {/snippet}
    </Dialog.Trigger>
  {/if}

  <Dialog.Content
    class="sm:max-w-screen-sm md:max-w-3xl lg:max-w-5xl xl:max-w-7xl"
  >
    <Dialog.Header>
      <Dialog.Title>Select Media</Dialog.Title>
      <Dialog.Description class="sr-only">
        Upload images or pick them from the gallery
      </Dialog.Description>
    </Dialog.Header>

    <Dialog.Body>
      <div class="flex h-[50svh] w-full gap-6 overflow-hidden xl:h-[60svh]">
        <div class="flex min-w-0 flex-1 flex-col gap-4">
          <Dropzone
            paste
            onFiles={uploadPicked}
            multiple={store.maxFiles !== 1}
            uploading={upload.mutation.isPending}
            progress={upload.progress}
          />

          <div class="flex min-h-0 flex-1 flex-col gap-4">
            <div class="flex items-center gap-2">
              <ImageIcon class="size-4 text-muted-foreground" />
              <div>
                <h5 class="text-sm font-medium">Media gallery</h5>
                <p class="text-xs text-muted-foreground">
                  Select existing media from the gallery
                </p>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <InputGroup.Root class="w-full sm:w-72">
                <InputGroup.Input
                  placeholder="Search by name"
                  aria-label="Search media"
                  bind:value={search}
                />
                <InputGroup.Addon>
                  <SearchIcon />
                </InputGroup.Addon>
              </InputGroup.Root>

              <ToggleGroup.Root
                type="single"
                variant="outline"
                size="sm"
                spacing={0}
                class="ms-auto"
                aria-label="Change view"
                bind:value={
                  () => view,
                  (next) => {
                    if (next) view = next as "list" | "grid";
                  }
                }
              >
                <ToggleGroup.Item value="list" aria-label="List view">
                  <ListIcon />
                </ToggleGroup.Item>
                <ToggleGroup.Item value="grid" aria-label="Grid view">
                  <LayoutGridIcon />
                </ToggleGroup.Item>
              </ToggleGroup.Root>
            </div>

            <div class="min-h-0 flex-1">
              <MediaGallery search={debouncedSearch} {view} />
            </div>
          </div>
        </div>

        {#if store.previewUrl}
          <div class="flex w-1/3 items-start justify-center">
            <div
              class="me-1 h-fit w-full space-y-3 rounded-lg border border-dashed bg-input-background px-4 pt-2 pb-4"
            >
              <div class="flex items-center justify-between px-1">
                <p class="font-medium text-muted-foreground select-none">
                  Preview
                </p>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Close preview"
                  onclick={() => (store.previewUrl = null)}
                >
                  <XIcon />
                </Button>
              </div>
              <div class="aspect-square overflow-hidden rounded-lg bg-white">
                <StoreImage
                  src={store.previewUrl}
                  alt="Media preview"
                  width={512}
                  height={512}
                  class="size-full object-contain"
                />
              </div>
            </div>
          </div>
        {/if}
      </div>
    </Dialog.Body>

    <Dialog.Footer>
      <Button variant="outline" onclick={() => (open = false)}>
        <XIcon data-icon="inline-start" />
        Close
      </Button>
      <Button onclick={done}>
        <CheckIcon data-icon="inline-start" />
        Done
      </Button>
    </Dialog.Footer>
  </Dialog.Content>
</Dialog.Root>
