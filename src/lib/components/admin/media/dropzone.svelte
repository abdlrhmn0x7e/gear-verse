<script lang="ts">
  import type { Snippet } from "svelte";
  import CloudUploadIcon from "~icons/lucide/cloud-upload";
  import LoaderCircleIcon from "~icons/lucide/loader-circle";
  import MousePointerClickIcon from "~icons/lucide/mouse-pointer-click";
  import UploadIcon from "~icons/lucide/upload";
  import {
    Button,
    type ButtonVariant,
  } from "#lib/components/ui/button/index.ts";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import { cn } from "#lib/utils/cn.ts";
  import {
    checkImageFiles,
    IMAGE_UPLOAD,
    rejectionMessage,
    type FileRejection,
  } from "./upload.ts";

  let {
    onFiles,
    onReject = (rejections) => toast.error(rejectionMessage(rejections)!),
    multiple = true,
    disabled = false,
    uploading = false,
    progress,
    types = IMAGE_UPLOAD.types,
    accept = IMAGE_UPLOAD.accept,
    maxSize = IMAGE_UPLOAD.maxSize,
    uploadButtonVariant = "default",
    paste = false,
    class: className,
    actions,
  }: {
    /** The files that passed the type and size checks. */
    onFiles: (files: File[]) => void;
    /** The files left out. Defaults to a toast naming the first. */
    onReject?: (rejections: FileRejection[]) => void;
    multiple?: boolean;
    disabled?: boolean;
    /** Shows the uploading state, and `progress` (0 to 1) as a bar. */
    uploading?: boolean;
    progress?: number;
    types?: string[];
    /** The file picker's filter. */
    accept?: string;
    /** Bytes. */
    maxSize?: number;
    uploadButtonVariant?: ButtonVariant;
    /** Takes files pasted anywhere on the page, such as a copied image. Without it, only while the pointer is over the dropzone. */
    paste?: boolean;
    class?: string;
    /** More buttons beside "Click to select files". */
    actions?: Snippet;
  } = $props();

  let input = $state<HTMLInputElement | null>(null);
  // dragenter and dragleave fire for every child crossed, so count them
  let depth = $state(0);
  const dragActive = $derived(depth > 0);
  let hovered = $state(false);
  const inactive = $derived(disabled || uploading);

  function take(files: File[]) {
    if (inactive || files.length === 0) return;
    const { accepted, rejected } = checkImageFiles(files, { types, maxSize });
    // a single-file dropzone keeps the first good file and says nothing of the rest
    const chosen = multiple ? accepted : accepted.slice(0, 1);
    if (rejected.length > 0) onReject(rejected);
    if (chosen.length > 0) onFiles(chosen);
  }

  function pasted(event: ClipboardEvent) {
    const files = [...(event.clipboardData?.files ?? [])];
    // pasted text has no files and goes to the field it was pasted into
    if (files.length === 0) return;
    event.preventDefault();
    take(files);
  }

  function hasFiles(event: DragEvent) {
    return event.dataTransfer?.types.includes("Files") ?? false;
  }
</script>

<svelte:document onpaste={paste || hovered ? pasted : undefined} />

<div
  data-slot="dropzone"
  data-drag-active={dragActive ? "" : undefined}
  role="region"
  aria-label="Upload files"
  aria-busy={uploading}
  class={cn(
    "flex min-h-36 flex-col items-center justify-center gap-2 rounded-lg border border-dashed bg-input-background p-4 text-center transition-colors duration-100 hover:bg-accent/50",
    dragActive && "bg-accent",
    inactive && "pointer-events-none opacity-50",
    className,
  )}
  onpointerenter={() => (hovered = true)}
  onpointerleave={() => (hovered = false)}
  ondragenter={(event) => {
    if (!hasFiles(event) || inactive) return;
    event.preventDefault();
    depth += 1;
  }}
  ondragover={(event) => {
    if (!hasFiles(event) || inactive) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
  }}
  ondragleave={() => (depth = Math.max(0, depth - 1))}
  ondrop={(event) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    depth = 0;
    take([...(event.dataTransfer?.files ?? [])]);
  }}
>
  <input
    bind:this={input}
    type="file"
    class="sr-only"
    tabindex="-1"
    aria-hidden="true"
    {accept}
    {multiple}
    disabled={inactive}
    onchange={(event) => {
      take([...(event.currentTarget.files ?? [])]);
      // the same file picked again should still fire change
      event.currentTarget.value = "";
    }}
  />

  {#if dragActive}
    <MousePointerClickIcon class="size-8 text-muted-foreground" />
    <p class="text-sm text-muted-foreground select-none">
      Drop files here to upload
    </p>
  {:else if uploading}
    <div class="flex items-center gap-2">
      <LoaderCircleIcon class="size-4 animate-spin text-muted-foreground" />
      <p class="text-sm text-muted-foreground select-none">
        Uploading files...
      </p>
    </div>
    {#if progress !== undefined}
      <div
        role="progressbar"
        aria-label="Upload progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
        class="h-1.5 w-full max-w-60 overflow-hidden rounded-full bg-muted"
      >
        <div
          class="h-full bg-primary transition-[width]"
          style="width: {progress * 100}%"
        ></div>
      </div>
    {/if}
  {:else}
    <div class="flex items-center gap-2">
      <CloudUploadIcon class="size-4 text-muted-foreground" />
      <p class="text-sm text-muted-foreground select-none">
        Drag and drop files here, click to select files, or paste an image
      </p>
    </div>

    <div class="flex items-center gap-2">
      <Button
        variant={uploadButtonVariant}
        size="sm"
        disabled={inactive}
        onclick={() => input?.click()}
      >
        <UploadIcon data-icon="inline-start" />
        Click to select files
      </Button>
      {@render actions?.()}
    </div>
  {/if}
</div>
