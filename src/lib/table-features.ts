import {
  columnVisibilityFeature,
  createExpandedRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  metaHelper,
  rowExpandingFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  sortFn_datetime,
  sortFn_text,
  tableFeatures,
} from "@tanstack/svelte-table";

/** What a column can tell the data grid about itself, as `columnDef.meta`. */
export type DataGridColumnMeta = {
  /** The column's name where the header shows something else (an icon, nothing). */
  headerTitle?: string;
  headerClassName?: string;
  cellClassName?: string;
};

/**
 * The feature set every data grid table is built with: sorting, paging, selection, expansion and hiding. The row
 * models only run on a table that sorts or pages its own rows; a list the server sorts and pages passes
 * `manualSorting` and `manualPagination`.
 */
export const dataGridFeatures = tableFeatures({
  columnVisibilityFeature,
  rowSortingFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  rowExpandingFeature,
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  expandedRowModel: createExpandedRowModel(),
  // "auto" sorting infers one of these from the first row's value, so all of them are registered
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    basic: sortFn_basic,
    datetime: sortFn_datetime,
    text: sortFn_text,
  },
  columnMeta: metaHelper<DataGridColumnMeta>(),
});

export type DataGridFeatures = typeof dataGridFeatures;
