<script lang="ts" generics="TData extends RowData">
  import {
    FlexRender,
    type Row,
    type RowData,
    type SvelteTable,
  } from "@tanstack/svelte-table";
  import type { Snippet } from "svelte";
  import { Skeleton } from "#lib/components/ui/skeleton/index.ts";
  import type { DataGridFeatures } from "#lib/table-features.ts";
  import { cn } from "#lib/utils/cn.ts";
  import {
    ReorderState,
    setReorder,
    type RowReorder,
  } from "./reorder.svelte.ts";

  let {
    table,
    isLoading = false,
    skeletonRows = 10,
    onRowClick,
    dense = false,
    expanded,
    reorder,
    empty,
    class: className,
    classes = {},
  }: {
    table: SvelteTable<DataGridFeatures, TData>;
    /** Placeholder rows in place of the body, one bar per column. */
    isLoading?: boolean;
    skeletonRows?: number;
    /** Click or Enter on a row; presses on a control inside the row are left to the control. */
    onRowClick?: (row: TData) => void;
    dense?: boolean;
    /** The panel under an expanded row. */
    expanded?: Snippet<[Row<DataGridFeatures, TData>]>;
    /** Lets rows be dragged into a new order through a `DataGridRowHandle` in one of their cells. */
    reorder?: RowReorder;
    /** One full-width row in place of the body when there are no rows. */
    empty?: Snippet;
    class?: string;
    classes?: {
      table?: string;
      header?: string;
      headerRow?: string;
      body?: string;
      bodyRow?: string;
    };
  } = $props();

  const drag = setReorder(new ReorderState(() => reorder));

  const columns = $derived(table.getVisibleLeafColumns());
  const rows = $derived(table.getRowModel().rows);

  const isControl = (target: EventTarget | null) =>
    target instanceof Element &&
    target.closest(
      'button, a, input, select, textarea, label, [role="checkbox"], [role="menuitem"], [data-cell-interactive]',
    ) !== null;

  function sortState(sorted: false | "asc" | "desc", canSort: boolean) {
    if (sorted === "asc") return "ascending";
    if (sorted === "desc") return "descending";
    return canSort ? "none" : undefined;
  }
</script>

<div
  data-slot="data-grid"
  class={cn("relative w-full overflow-hidden", className)}
>
  <table
    class={cn(
      "w-full min-w-full table-auto caption-bottom border-separate border-spacing-0 text-start align-middle text-sm text-foreground",
      classes.table,
    )}
  >
    <thead class={classes.header}>
      {#each table.getHeaderGroups() as group (group.id)}
        <tr class={cn("[&>th]:border-b", classes.headerRow)}>
          {#each group.headers as header (header.id)}
            <th
              scope="col"
              colspan={header.colSpan > 1 ? header.colSpan : undefined}
              aria-sort={sortState(
                header.column.getIsSorted(),
                header.column.getCanSort(),
              )}
              class={cn(
                "relative h-10 text-start align-middle font-medium text-foreground [&:has([role=checkbox])]:pe-0",
                dense ? "h-8 px-2" : "px-3",
                header.column.columnDef.meta?.headerClassName,
              )}
            >
              {#if !header.isPlaceholder}
                <FlexRender {header} />
              {/if}
            </th>
          {/each}
        </tr>
      {/each}
    </thead>
    <tbody class={classes.body}>
      {#if isLoading}
        {#each { length: skeletonRows }, index (index)}
          <tr class={cn("[&:not(:last-child)>td]:border-b", classes.bodyRow)}>
            {#each columns as column (column.id)}
              <td
                class={cn(
                  "align-middle",
                  dense ? "px-2 py-1.5" : "px-3 py-2",
                  column.columnDef.meta?.cellClassName,
                )}
              >
                <Skeleton class="h-4 w-full min-w-8" />
              </td>
            {/each}
          </tr>
        {/each}
      {:else if rows.length === 0 && empty}
        <tr>
          <td colspan={Math.max(columns.length, 1)}>{@render empty()}</td>
        </tr>
      {:else}
        {#each rows as row (row.id)}
          <tr
            data-row-id={row.id}
            data-state={row.getIsSelected() ? "selected" : undefined}
            data-dragging={drag.activeId === row.id || undefined}
            data-drop-target={drag.overId === row.id || undefined}
            tabindex={onRowClick ? 0 : undefined}
            onclick={(event) => {
              if (!onRowClick || isControl(event.target)) return;
              onRowClick(row.original);
            }}
            onkeydown={(event) => {
              if (
                onRowClick &&
                event.key === "Enter" &&
                event.target === event.currentTarget
              )
                onRowClick(row.original);
            }}
            class={cn(
              "outline-none hover:bg-muted/40 focus-visible:bg-muted/40 data-[state=selected]:bg-muted/50 [&:not(:last-child)>td]:border-b",
              onRowClick && "cursor-pointer",
              "data-dragging:opacity-50 data-drop-target:bg-muted",
              classes.bodyRow,
            )}
          >
            {#each row.getVisibleCells() as cell (cell.id)}
              <td
                class={cn(
                  "align-middle",
                  dense ? "px-2 py-1.5" : "px-3 py-2",
                  cell.column.columnDef.meta?.cellClassName,
                )}
              >
                <FlexRender {cell} />
              </td>
            {/each}
          </tr>
          {#if expanded && row.getIsExpanded()}
            <tr class="[&:not(:last-child)>td]:border-b">
              <td colspan={columns.length}>{@render expanded(row)}</td>
            </tr>
          {/if}
        {/each}
      {/if}
    </tbody>
  </table>
</div>
