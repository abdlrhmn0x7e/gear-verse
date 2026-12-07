<script lang="ts">
  import type { Editor } from "@tiptap/core";
  import { z } from "zod";
  import AlignCenterIcon from "~icons/lucide/align-center";
  import AlignJustifyIcon from "~icons/lucide/align-justify";
  import AlignLeftIcon from "~icons/lucide/align-left";
  import AlignRightIcon from "~icons/lucide/align-right";
  import BoldIcon from "~icons/lucide/bold";
  import Heading1Icon from "~icons/lucide/heading-1";
  import Heading2Icon from "~icons/lucide/heading-2";
  import Heading3Icon from "~icons/lucide/heading-3";
  import HeadingIcon from "~icons/lucide/heading";
  import HighlighterIcon from "~icons/lucide/highlighter";
  import ImagePlusIcon from "~icons/lucide/image-plus";
  import ItalicIcon from "~icons/lucide/italic";
  import LinkIcon from "~icons/lucide/link";
  import ListIcon from "~icons/lucide/list";
  import ListOrderedIcon from "~icons/lucide/list-ordered";
  import Maximize2Icon from "~icons/lucide/maximize-2";
  import Minimize2Icon from "~icons/lucide/minimize-2";
  import RedoIcon from "~icons/lucide/redo";
  import StrikethroughIcon from "~icons/lucide/strikethrough";
  import UnderlineIcon from "~icons/lucide/underline";
  import UndoIcon from "~icons/lucide/undo";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as DrawerDialog from "#lib/components/ui/drawer-dialog/index.ts";
  import * as DropdownMenu from "#lib/components/ui/dropdown-menu/index.ts";
  import { Input } from "#lib/components/ui/input/index.ts";
  import { Label } from "#lib/components/ui/label/index.ts";
  import { Separator } from "#lib/components/ui/separator/index.ts";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import { imageNodes } from "#lib/editor/verse-editor.ts";
  import { cn } from "#lib/utils/cn.ts";
  import MediaDialog from "../media/media-dialog.svelte";
  import { MediaStore, setMediaStore } from "../media/media-store.svelte.ts";
  import MenuButton from "./menu-button.svelte";

  let {
    editor,
    version,
    expanded = false,
    onExpand,
    disableTooltips = false,
    class: className,
  }: {
    editor: Editor;
    /** Bumped on every transaction, so the buttons follow the selection. */
    version: number;
    expanded?: boolean;
    onExpand: () => void;
    disableTooltips?: boolean;
    class?: string;
  } = $props();

  // the image picker keeps its own picks, apart from any form's media around the editor
  setMediaStore(new MediaStore());

  const tooltip = $derived(!disableTooltips);
  const active = $derived.by(() => {
    void version;
    return {
      canUndo: editor.can().chain().undo().run(),
      canRedo: editor.can().chain().redo().run(),
      heading: ([1, 2, 3] as const).find((level) =>
        editor.isActive("heading", { level }),
      ),
      bulletList: editor.isActive("bulletList"),
      orderedList: editor.isActive("orderedList"),
      bold: editor.isActive("bold"),
      italic: editor.isActive("italic"),
      strike: editor.isActive("strike"),
      underline: editor.isActive("underline"),
      highlight: editor.isActive("highlight"),
      link: editor.isActive("link"),
      align: (["left", "center", "right", "justify"] as const).find((align) =>
        editor.isActive({ textAlign: align }),
      ),
    };
  });

  const chain = () => editor.chain().focus();

  const headings = [
    { level: 1, label: "Heading 1", Icon: Heading1Icon },
    { level: 2, label: "Heading 2", Icon: Heading2Icon },
    { level: 3, label: "Heading 3", Icon: Heading3Icon },
  ] as const;
  const alignments = [
    { align: "left", label: "Left", Icon: AlignLeftIcon },
    { align: "center", label: "Center", Icon: AlignCenterIcon },
    { align: "right", label: "Right", Icon: AlignRightIcon },
    { align: "justify", label: "Justify", Icon: AlignJustifyIcon },
  ] as const;

  const id = $props.id();
  let linkOpen = $state(false);
  let url = $state("");

  function addLink() {
    const result = z.url().safeParse(url);
    if (!result.success) {
      toast.error("Invalid URL. Please enter a valid URL.");
      return;
    }
    chain().setLink({ href: result.data }).run();
    url = "";
    linkOpen = false;
  }
</script>

{#snippet separator()}
  <Separator orientation="vertical" class="mx-2 data-vertical:h-4" />
{/snippet}

<div
  role="toolbar"
  aria-label="Formatting"
  class={cn(
    "flex flex-wrap items-center justify-center gap-1 border-b p-0.5",
    className,
  )}
>
  <MenuButton
    label="Undo"
    {tooltip}
    disabled={!active.canUndo}
    onclick={() => chain().undo().run()}
  >
    <UndoIcon />
  </MenuButton>
  <MenuButton
    label="Redo"
    {tooltip}
    disabled={!active.canRedo}
    onclick={() => chain().redo().run()}
  >
    <RedoIcon />
  </MenuButton>

  {@render separator()}

  <DropdownMenu.Root>
    <DropdownMenu.Trigger>
      {#snippet child({ props })}
        <MenuButton label="Headings" {tooltip} {...props}>
          <HeadingIcon />
        </MenuButton>
      {/snippet}
    </DropdownMenu.Trigger>
    <DropdownMenu.Content align="start">
      {#each headings as { level, label, Icon } (level)}
        <DropdownMenu.Item
          variant={active.heading === level ? "destructive" : "default"}
          onSelect={() => chain().toggleHeading({ level }).run()}
        >
          <Icon />
          {label}
        </DropdownMenu.Item>
      {/each}
    </DropdownMenu.Content>
  </DropdownMenu.Root>

  <DropdownMenu.Root>
    <DropdownMenu.Trigger>
      {#snippet child({ props })}
        <MenuButton label="Lists" {tooltip} {...props}>
          <ListIcon />
        </MenuButton>
      {/snippet}
    </DropdownMenu.Trigger>
    <DropdownMenu.Content align="start">
      <DropdownMenu.Item
        variant={active.bulletList ? "destructive" : "default"}
        onSelect={() => chain().toggleBulletList().run()}
      >
        <ListIcon />
        Unordered List
      </DropdownMenu.Item>
      <DropdownMenu.Item
        variant={active.orderedList ? "destructive" : "default"}
        onSelect={() => chain().toggleOrderedList().run()}
      >
        <ListOrderedIcon />
        Ordered List
      </DropdownMenu.Item>
    </DropdownMenu.Content>
  </DropdownMenu.Root>

  {@render separator()}

  <MenuButton
    label="Bold"
    {tooltip}
    pressed={active.bold}
    onclick={() => chain().toggleBold().run()}
  >
    <BoldIcon />
  </MenuButton>
  <MenuButton
    label="Italic"
    {tooltip}
    pressed={active.italic}
    onclick={() => chain().toggleItalic().run()}
  >
    <ItalicIcon />
  </MenuButton>
  <MenuButton
    label="Underline"
    {tooltip}
    pressed={active.underline}
    onclick={() => chain().toggleUnderline().run()}
  >
    <UnderlineIcon />
  </MenuButton>
  <MenuButton
    label="Strikethrough"
    {tooltip}
    pressed={active.strike}
    onclick={() => chain().toggleStrike().run()}
  >
    <StrikethroughIcon />
  </MenuButton>
  <MenuButton
    label="Highlight"
    {tooltip}
    pressed={active.highlight}
    onclick={() => chain().toggleHighlight().run()}
  >
    <HighlighterIcon />
  </MenuButton>

  {@render separator()}

  <DropdownMenu.Root>
    <DropdownMenu.Trigger>
      {#snippet child({ props })}
        <MenuButton label="Alignment" {tooltip} {...props}>
          <AlignJustifyIcon />
        </MenuButton>
      {/snippet}
    </DropdownMenu.Trigger>
    <DropdownMenu.Content align="start">
      {#each alignments as { align, label, Icon } (align)}
        <DropdownMenu.Item
          variant={active.align === align ? "destructive" : "default"}
          onSelect={() => chain().setTextAlign(align).run()}
        >
          <Icon />
          {label}
        </DropdownMenu.Item>
      {/each}
    </DropdownMenu.Content>
  </DropdownMenu.Root>

  <MenuButton
    label="Link"
    {tooltip}
    pressed={active.link}
    onclick={() => (linkOpen = true)}
  >
    <LinkIcon />
  </MenuButton>

  {@render separator()}

  <MediaDialog
    tooltip={tooltip ? "Add image" : undefined}
    onSelect={(media) =>
      editor
        .chain()
        .insertContent(imageNodes(media.map((m) => m.url)))
        .focus()
        .run()}
  >
    {#snippet trigger({ props })}
      <Button variant="ghost" size="icon" aria-label="Add image" {...props}>
        <ImagePlusIcon />
      </Button>
    {/snippet}
  </MediaDialog>

  <MenuButton
    label={expanded ? "Minimize" : "Expand"}
    {tooltip}
    onclick={onExpand}
  >
    {#if expanded}<Minimize2Icon />{:else}<Maximize2Icon />{/if}
  </MenuButton>
</div>

<DrawerDialog.Root bind:open={linkOpen}>
  <DrawerDialog.Content>
    <DrawerDialog.Header>
      <DrawerDialog.Title>Add Link</DrawerDialog.Title>
      <DrawerDialog.Description>
        Add a link to the editor
      </DrawerDialog.Description>
    </DrawerDialog.Header>
    <div class="space-y-2">
      <Label for="{id}-url">URL</Label>
      <Input
        id="{id}-url"
        bind:value={url}
        onkeydown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            addLink();
          }
        }}
      />
    </div>
    <DrawerDialog.Footer>
      <Button onclick={addLink}>
        <LinkIcon data-icon="inline-start" />
        Add Link
      </Button>
    </DrawerDialog.Footer>
  </DrawerDialog.Content>
</DrawerDialog.Root>
