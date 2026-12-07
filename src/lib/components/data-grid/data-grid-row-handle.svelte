<script lang="ts" generics="TData extends RowData">
  import type { Row, RowData } from "@tanstack/svelte-table";
  import DragDropHorizontalIcon from "~icons/hugeicons/drag-drop-horizontal";
  import type { DataGridFeatures } from "#lib/table-features.ts";
  import { getReorder } from "./reorder.svelte.ts";

  let {
    row,
    disabledLabel = "Reordering is off",
  }: {
    row: Row<DataGridFeatures, TData>;
    /** Why the handle is off, while the grid has no `reorder`. */
    disabledLabel?: string;
  } = $props();

  const drag = getReorder();
  const reorder = $derived(drag?.get());

  function rowIdAt(x: number, y: number) {
    const tr = document
      .elementFromPoint(x, y)
      ?.closest<HTMLElement>("tr[data-row-id]");
    return tr?.dataset.rowId ?? null;
  }

  function onpointerdown(event: PointerEvent & { currentTarget: HTMLElement }) {
    if (!drag || !reorder || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.activeId = row.id;
  }

  function onpointermove(event: PointerEvent) {
    if (!drag || drag.activeId !== row.id) return;
    const over = rowIdAt(event.clientX, event.clientY);
    drag.overId = over && drag.allows(row.id, over) ? over : null;
  }

  function onpointerup() {
    if (!drag || drag.activeId !== row.id) return;
    const over = drag.overId;
    drag.activeId = drag.overId = null;
    if (over) reorder?.onMove(row.id, over);
  }

  // Up and Down step the row past its neighbour
  function onkeydown(event: KeyboardEvent) {
    if (!drag || !reorder) return;
    const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const neighbour = reorder.ids[reorder.ids.indexOf(row.id) + step];
    if (neighbour && drag.allows(row.id, neighbour))
      reorder.onMove(row.id, neighbour);
  }
</script>

<button
  type="button"
  disabled={!reorder}
  title={reorder ? undefined : disabledLabel}
  aria-label={reorder
    ? "Drag to reorder, or press the up and down arrows"
    : disabledLabel}
  class="inline-flex size-7 cursor-grab touch-none items-center justify-center rounded-full text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-40"
  {onpointerdown}
  {onpointermove}
  {onpointerup}
  onpointercancel={onpointerup}
  {onkeydown}
>
  <DragDropHorizontalIcon class="size-4" stroke-width="2" />
</button>
