<script lang="ts">
  import ChevronRightIcon from "~icons/lucide/chevron-right";
  import EllipsisVerticalIcon from "~icons/lucide/ellipsis-vertical";
  import FolderIcon from "~icons/lucide/folder";
  import GripVerticalIcon from "~icons/lucide/grip-vertical";
  import PencilIcon from "~icons/lucide/pencil";
  import PlusIcon from "~icons/lucide/plus";
  import TrashIcon from "~icons/lucide/trash";
  import { usePart } from "@ui-sdk/svelte/primitive";
  import ArabicStatusMarker from "#lib/components/admin/arabic-status-marker.svelte";
  import * as DropdownMenu from "#lib/components/ui/dropdown-menu/index.ts";
  import { iconsMap } from "#lib/icons-map.ts";
  import type { CategoryTree } from "#lib/schemas/entities/category.ts";
  import { cn } from "#lib/utils/cn.ts";
  import { categoryArabicStatus } from "./categories.ts";
  import { categoryTree } from "./category-tree.ts";

  let {
    category,
    depth,
    hasChildren,
    open,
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
    selected: boolean;
    onToggle: () => void;
    onSelect: () => void;
    onAdd: () => void;
    onEdit: () => void;
    onDelete: () => void;
  } = $props();

  const key = $derived(String(category.id));
  const row = usePart(categoryTree, "row", () => ({ value: key }));
  const handle = usePart(categoryTree, "handle", () => ({ value: key }));

  const Icon = $derived(iconsMap.get(category.icon) ?? FolderIcon);
  const arabic = $derived(categoryArabicStatus(category));
</script>

<div
  {...row.slot({
    class: cn(
      "group flex h-8 items-center gap-1 rounded-lg pr-1 pl-0.5 text-sm transition-colors hover:bg-accent/60",
      selected && "bg-accent font-medium text-foreground hover:bg-accent",
      "data-moving:bg-accent data-moving:ring-2 data-moving:ring-primary/30",
    ),
  })}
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
    aria-label="Move {category.name}"
    title="Drag to move, or press Space then use the arrow keys"
    {...handle.slot({
      class:
        "flex size-6 shrink-0 cursor-grab items-center justify-center rounded-md text-muted-foreground opacity-0 transition-opacity outline-none group-hover:opacity-100 hover:text-foreground focus-visible:opacity-100 focus-visible:ring-3 focus-visible:ring-ring/50 active:cursor-grabbing aria-pressed:opacity-100",
    })}
  >
    <GripVerticalIcon class="size-4" />
  </button>
</div>
