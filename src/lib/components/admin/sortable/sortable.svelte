<script lang="ts" generics="T">
  import type { ReorderOrientation } from "@ui-sdk/core";
  import { usePart, usePrimitive } from "@ui-sdk/svelte/primitive";
  import { setContext, untrack, type Snippet } from "svelte";
  import { prefersReducedMotion } from "svelte/motion";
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

  type Point = { x: number; y: number };

  let {
    items = $bindable(),
    getKey,
    orientation = "vertical",
    handle = false,
    preview = false,
    getLabel,
    onReorder,
    onDragOutside,
    onDropOutside,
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
    /** Drag a copy above the page, so an item can leave a scrolling container. */
    preview?: boolean;
    /** What screen readers call an item while it moves. Defaults to its text. */
    getLabel?: (item: T) => string;
    onReorder?: (items: T[]) => void;
    /** Where the pointer is while it drags an item outside the list, and `null` once it's back or the drag ends. */
    onDragOutside?: (item: T, point: Point | null) => void;
    /** An item was dropped outside the list. Return `true` when it went somewhere, so it doesn't fly back. */
    onDropOutside?: (item: T, point: Point) => boolean;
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

  // while a drag is outside the list, the list keeps its saved order and a drop there reorders nothing
  let outside = $state(false);

  const instance = usePrimitive(sortable, () => ({
    id,
    value: [...byKey.keys()],
    orientation,
    preview,
    label:
      getLabel &&
      ((key: string) => {
        const item = byKey.get(key);
        return item === undefined ? undefined : getLabel(item);
      }),
    onValueChange: (keys: string[], details) => {
      if (outside) return details.cancel();
      items = keys.map((key) => byKey.get(key)!);
      onReorder?.(items);
    },
  }));
  setContext(sortable, instance);
  const root = usePart(instance, "root");
  const order = $derived(outside ? [...byKey.keys()] : root.state.order);

  let list = $state<HTMLElement>();
  const elements = () =>
    list
      ? [...list.querySelectorAll<HTMLElement>(":scope > [data-sortable-key]")]
      : [];
  const isOutside = ({ x, y }: Point) => {
    const box = list?.getBoundingClientRect();
    return (
      !!box && (x < box.left || x > box.right || y < box.top || y > box.bottom)
    );
  };

  // where the dragged item settles from once a drag ends: the copy or the item, where the pointer left it
  let settle: { key: string; rect: DOMRect } | undefined;

  $effect(() => {
    const key = root.state.dragging;
    if (key === null) return;
    const item = untrack(() => byKey.get(key));
    if (item === undefined) return;
    const leaves = !!(onDragOutside || onDropOutside);
    const dragged = () =>
      (preview && document.querySelector("[data-drag-preview]")) ||
      list?.querySelector(`[data-sortable-key="${CSS.escape(key)}"]`);
    let last: DOMRect | undefined;
    let landed = false;

    const move = (event: PointerEvent) => {
      last = dragged()?.getBoundingClientRect();
      if (!leaves) return;
      const point = { x: event.clientX, y: event.clientY };
      outside = isOutside(point);
      onDragOutside?.(item, outside ? point : null);
    };
    // capture, so it runs before the drag ends and the copy goes
    const up = (event: PointerEvent) => {
      last = dragged()?.getBoundingClientRect();
      const point = { x: event.clientX, y: event.clientY };
      if (leaves) outside = isOutside(point);
      landed = outside && !!onDropOutside?.(item, point);
    };
    window.addEventListener("pointermove", move, true);
    window.addEventListener("pointerup", up, true);
    return () => {
      window.removeEventListener("pointermove", move, true);
      window.removeEventListener("pointerup", up, true);
      if (!landed && last) settle = { key, rect: last };
      outside = false;
      onDragOutside?.(item, null);
    };
  });

  // FLIP: items glide to a new place instead of jumping, and a dropped item settles from where it was let go
  let before = new Map<string, DOMRect>();
  const glides = new WeakMap<Element, Animation>();
  $effect.pre(() => {
    void order;
    void root.state.dragging;
    before = new Map(
      elements().map((el) => [
        el.dataset.sortableKey!,
        el.getBoundingClientRect(),
      ]),
    );
  });
  $effect(() => {
    void order;
    const dragging = root.state.dragging;
    const from = settle;
    settle = undefined;
    if (untrack(() => prefersReducedMotion.current)) return;
    for (const el of elements()) {
      const key = el.dataset.sortableKey!;
      // without a preview the dragged item follows the pointer itself
      if (key === dragging && !preview) continue;
      const first = from?.key === key ? from.rect : before.get(key);
      if (!first) continue;
      glides.get(el)?.cancel();
      const last = el.getBoundingClientRect();
      const dx = first.left - last.left;
      const dy = first.top - last.top;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) continue;
      glides.set(
        el,
        el.animate(
          [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }],
          // the admin's --ease-out
          { duration: 200, easing: "cubic-bezier(0.25, 1, 0.5, 1)" },
        ),
      );
    }
  });
</script>

<div
  role="list"
  aria-label={ariaLabel}
  bind:this={list}
  {...root.slot({ class: cn("group/sortable", className) })}
>
  {#each order as key, index (key)}
    {@const item = byKey.get(key)}
    {#if item !== undefined}
      {#snippet grip()}
        <SortableHandle value={key} class={handleClass} />
      {/snippet}
      <SortableItem value={key} {handle} {preview} class={itemClass}>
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
