<script lang="ts">
  import type { Editor } from "@tiptap/core";
  import { onMount } from "svelte";
  import * as Dialog from "#lib/components/ui/dialog/index.ts";
  import { Skeleton } from "#lib/components/ui/skeleton/index.ts";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import {
    createVerseEditor,
    type JSONContent,
  } from "#lib/editor/verse-editor.ts";
  import { cn } from "#lib/utils/cn.ts";
  import { checkImageFiles, rejectionMessage } from "../media/upload.ts";
  import { createUploadMutation } from "../media/upload-mutation.svelte.ts";
  import EditorMenuBar from "./editor-menu-bar.svelte";

  let {
    content,
    onUpdate,
    arabic = false,
    label,
    class: className,
  }: {
    /** The stored Tiptap JSON. Read once, when the editor starts. */
    content?: JSONContent | null;
    /** Hears the document as Tiptap JSON after every change. */
    onUpdate?: (json: JSONContent) => void;
    /** Arabic copy: right to left inside an LTR admin */
    arabic?: boolean;
    /** The field's name for screen readers, which can't follow a label to a contenteditable. */
    label?: string;
    class?: string;
  } = $props();

  let editor = $state.raw<Editor | null>(null);
  // bumped on every transaction, so the menu bar follows the selection
  let version = $state(0);
  let expanded = $state(false);
  // the editor's own element, moved between the inline box and the expanded dialog
  let surface = $state.raw<HTMLElement | null>(null);

  const upload = createUploadMutation();

  async function uploadImages(files: File[]) {
    const { accepted, rejected } = checkImageFiles(files);
    if (rejected.length > 0) toast.error(rejectionMessage(rejected)!);
    if (accepted.length === 0) return [];

    const uploading = toast.loading(
      `Uploading ${accepted.map((file) => file.name).join(", ")}...`,
    );
    try {
      const media = await upload.mutation.mutateAsync(accepted);
      return media.map((item) => item.url);
    } finally {
      toast.dismiss(uploading);
    }
  }

  onMount(() => {
    const element = document.createElement("div");
    element.className = "size-full";
    const instance = createVerseEditor({
      element,
      content,
      arabic,
      label,
      onUpdate: (json) => onUpdate?.(json),
      onTransaction: () => version++,
      uploadImages,
    });
    surface = element;
    editor = instance;
    return () => instance.destroy();
  });

  function host(target: HTMLElement) {
    if (surface) target.appendChild(surface);
  }

  const focus = () => editor?.chain().focus().run();
</script>

{#if !editor}
  <Skeleton class="h-60 w-full" />
{:else}
  <div
    data-slot="editor"
    class={cn(
      "surface-control w-full rounded-lg text-base/5 surface-field transition-[color,background-color,box-shadow,border-color] has-disabled:opacity-64 has-aria-invalid:border-destructive sm:text-sm",
      className,
    )}
  >
    {#if !expanded}
      <EditorMenuBar
        {editor}
        {version}
        expanded={false}
        onExpand={() => (expanded = true)}
        class="shrink-0"
      />
      <!-- svelte-ignore a11y_click_events_have_key_events -->
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div class="max-h-[32rem] min-h-50 overflow-y-auto p-4" onclick={focus}>
        <div class="size-full" {@attach host}></div>
      </div>
    {/if}
  </div>

  <Dialog.Root bind:open={expanded}>
    <Dialog.Content
      showCloseButton={false}
      class="flex h-[95svh] w-full max-w-[calc(100%-2rem)] flex-col gap-1 rounded-lg p-1 sm:max-w-[80svw]"
    >
      <Dialog.Title class="sr-only">{label ?? "Editor"}</Dialog.Title>
      <EditorMenuBar
        {editor}
        {version}
        expanded
        onExpand={() => (expanded = false)}
        disableTooltips
        class="shrink-0"
      />
      <!-- svelte-ignore a11y_click_events_have_key_events -->
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div class="flex-1 overflow-y-auto p-4" onclick={focus}>
        <div class="w-full pb-24" {@attach host}></div>
      </div>
    </Dialog.Content>
  </Dialog.Root>
{/if}
