<script lang="ts" generics="T">
  import type { ReorderOrientation } from "@ui-sdk/core";
  import { usePart, usePrimitive } from "@ui-sdk/svelte/primitive";
  import { setContext, type Snippet } from "svelte";
  import { cn } from "#lib/utils/cn.ts";
  import { sortable } from "./sortable.ts";
  import SortableHandle from "./sortable-handle.svelte";
  import SortableItem from "./sortable-item.svelte";

  type ItemContext = {
    index: number;
    /** Whether a pointer is dragging this item. */
    dragging: boolean;
    /** Whether the item is picked up, by the pointer or the keyboard. */
    moving: boolean;
    /** The grip button, with `handle` on. Render it where the grip goes. */
    handle?: Snippet;
  };

  let {
    items = $bindable(),
    getKey,
    orientation = "vertical",
    handle = false,
    getLabel,
    onReorder,
    class: className,
    itemClass,
    handleClass,
    item: itemSnippet,
    "aria-label": ariaLabel,
  }: {
    /** The items, in order. Bind it, or read the new order in `onReorder`. */
    items: T[];
    /** A stable, unique key for each item. */
    getKey: (item: T) => string | number;
    /** `grid` for items that wrap into rows. */
    orientation?: ReorderOrientation;
    /** Drag by a grip button instead of the whole item, for items that hold their own controls. */
    handle?: boolean;
    /** What screen readers call an item while it moves. Defaults to its text. */
    getLabel?: (item: T) => string;
    onReorder?: (items: T[]) => void;
    class?: string;
    itemClass?: string;
    handleClass?: string;
    item: Snippet<[T, ItemContext]>;
    "aria-label"?: string;
  } = $props();

  const id = $props.id();
  const byKey = $derived(
    new Map(items.map((item) => [String(getKey(item)), item])),
  );

  const instance = usePrimitive(sortable, () => ({
    id,
    value: [...byKey.keys()],
    orientation,
    label:
      getLabel &&
      ((key: string) => {
        const item = byKey.get(key);
        return item === undefined ? undefined : getLabel(item);
      }),
    onValueChange: (keys: string[]) => {
      items = keys.map((key) => byKey.get(key)!);
      onReorder?.(items);
    },
  }));
  setContext(sortable, instance);
  const root = usePart(instance, "root");
</script>

<div
  role="list"
  aria-label={ariaLabel}
  {...root.slot({ class: cn("group/sortable", className) })}
>
  {#each root.state.order as key, index (key)}
    {@const item = byKey.get(key)}
    {#if item !== undefined}
      {#snippet grip()}
        <SortableHandle value={key} class={handleClass} />
      {/snippet}
      <SortableItem value={key} {handle} class={itemClass}>
        {#snippet children(state)}
          {@render itemSnippet(item, {
            index,
            dragging: state.dragging,
            moving: state.moving,
            handle: handle ? grip : undefined,
          })}
        {/snippet}
      </SortableItem>
    {/if}
  {/each}
</div>
