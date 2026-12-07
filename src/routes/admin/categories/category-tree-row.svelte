<script lang="ts">
  import ChevronRightIcon from "~icons/lucide/chevron-right";
  import EllipsisVerticalIcon from "~icons/lucide/ellipsis-vertical";
  import FolderIcon from "~icons/lucide/folder";
  import GripVerticalIcon from "~icons/lucide/grip-vertical";
  import PencilIcon from "~icons/lucide/pencil";
  import PlusIcon from "~icons/lucide/plus";
  import TrashIcon from "~icons/lucide/trash";
  import ArabicStatusMarker from "#lib/components/admin/arabic-status-marker.svelte";
  import * as DropdownMenu from "#lib/components/ui/dropdown-menu/index.ts";
  import { iconsMap } from "#lib/icons-map.ts";
  import type { CategoryTree } from "#lib/schemas/entities/category.ts";
  import { cn } from "#lib/utils/cn.ts";
  import { categoryArabicStatus } from "./categories.ts";
  import { getCategoryDrop } from "./category-drop.svelte.ts";

  let {
    category,
    depth,
    hasChildren,
    open,
    carried,
    selected,
    onToggle,
    onSelect,
    onAdd,
    onEdit,
    onDelete,
  }: {
    category: CategoryTree;
    depth: number;
    hasChildren: boolean;
    open: boolean;
    /** Whether it's dragged, itself or under the category that is. */
    carried: boolean;
    selected: boolean;
    onToggle: () => void;
    onSelect: () => void;
    onAdd: () => void;
    onEdit: () => void;
    onDelete: () => void;
  } = $props();

  const drop = getCategoryDrop();
  const dragged = $derived({
    kind: "category" as const,
    id: category.id,
    name: category.name,
  });
  const over = $derived(drop.over === category.id);
  const held = $derived(drop.keyboard && drop.dragged?.id === category.id);
  let row = $state<HTMLElement>();

  const Icon = $derived(iconsMap.get(category.icon) ?? FolderIcon);
  const arabic = $derived(categoryArabicStatus(category));
</script>

<!-- a drop target: a dragged category lands under it, a dragged product moves into it. The highlight is a layer
     that fades in, and the drag copy (data-drag-preview) is a lifted card -->
<div
  bind:this={row}
  data-drop-target={category.id}
  data-drop-name={category.name}
  data-over={over ? "" : undefined}
  data-carried={carried ? "" : undefined}
  class={cn(
    "group relative isolate flex h-8 items-center gap-1 rounded-lg pr-1 pl-0.5 text-sm transition-[color,background-color,opacity] duration-150 ease-out hover:bg-accent/60",
    selected && "bg-accent font-medium text-foreground hover:bg-accent",
    "before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-lg before:bg-accent before:opacity-0 before:ring-2 before:ring-primary/40 before:transition-opacity before:duration-150 before:ease-out data-over:before:opacity-100",
    "data-carried:opacity-40",
    "data-drag-preview:scale-[1.03] data-drag-preview:bg-popover data-drag-preview:font-medium data-drag-preview:opacity-100 data-drag-preview:shadow-lg data-drag-preview:ring-1 data-drag-preview:ring-border data-drag-preview:transition-[scale] motion-reduce:data-drag-preview:scale-100 starting:data-drag-preview:scale-100",
  )}
>
  <!-- one guide per level, where legacy's nested lists drew their left border -->
  {#each { length: depth }, level (level)}
    <span
      aria-hidden="true"
      class="relative w-[1.4375rem] shrink-0 self-stretch before:absolute before:inset-y-0 before:left-[1.0625rem] before:border-l before:border-border/70"
    ></span>
  {/each}

  {#if hasChildren}
    <button
      type="button"
      aria-label="Show sub-categories of {category.name}"
      aria-expanded={open}
      onclick={onToggle}
      class="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:outline-none aria-expanded:[&>svg]:rotate-90"
    >
      <ChevronRightIcon class="size-4 transition-transform" />
    </button>
  {:else}
    <span class="size-6 shrink-0"></span>
  {/if}

  <button
    type="button"
    onclick={onSelect}
    aria-current={selected ? "true" : undefined}
    class="flex h-full min-w-0 flex-1 cursor-pointer items-center gap-2 text-left focus-visible:outline-none"
  >
    <Icon class={cn("size-4 shrink-0", !selected && "text-muted-foreground")} />
    <span class="truncate">{category.name}</span>
  </button>
  <!-- reviewed shows nothing, so the tree stays quiet; a button of its own, so it sits beside the select button -->
  {#if arabic !== "reviewed"}<ArabicStatusMarker status={arabic} />{/if}

  <DropdownMenu.Root>
    <DropdownMenu.Trigger
      aria-label="Category actions"
      class="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:text-foreground focus-visible:opacity-100 focus-visible:outline-none data-[state=open]:opacity-100"
    >
      <EllipsisVerticalIcon class="size-4" />
    </DropdownMenu.Trigger>
    <DropdownMenu.Content
      side="right"
      align="start"
      class="max-w-64"
      sideOffset={20}
      alignOffset={-8}
    >
      <DropdownMenu.Group>
        <DropdownMenu.Label>Actions</DropdownMenu.Label>
        <DropdownMenu.Separator />
        <DropdownMenu.Item onSelect={onAdd}>
          <PlusIcon />
          Add a Sub-Category
        </DropdownMenu.Item>
        <DropdownMenu.Item onSelect={onEdit}>
          <PencilIcon />
          Edit Category
        </DropdownMenu.Item>
        <DropdownMenu.Item variant="destructive" onSelect={onDelete}>
          <TrashIcon />
          Remove Category
        </DropdownMenu.Item>
      </DropdownMenu.Group>
    </DropdownMenu.Content>
  </DropdownMenu.Root>

  <button
    type="button"
    aria-label="Move {category.name}"
    aria-pressed={held ? "true" : undefined}
    title="Drag onto another category to put it there, or press Space then Up and Down"
    data-grip={category.id}
    style="touch-action:none"
    onpointerdown={(event) => row && drop.pointerdown(event, row, dragged)}
    onkeydown={(event) => drop.keydown(event, dragged)}
    onblur={() => drop.blur(dragged)}
    class="flex size-6 shrink-0 cursor-grab items-center justify-center rounded-md text-muted-foreground opacity-0 transition-opacity outline-none group-hover:opacity-100 group-data-drag-preview:opacity-100 hover:text-foreground focus-visible:opacity-100 focus-visible:ring-3 focus-visible:ring-ring/50 active:cursor-grabbing aria-pressed:opacity-100"
  >
    <GripVerticalIcon class="size-4" />
  </button>
</div>
