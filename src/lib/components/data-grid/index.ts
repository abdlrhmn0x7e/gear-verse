import {
  renderComponent,
  type ColumnDef,
  type HeaderContext,
  type RowData,
} from "@tanstack/svelte-table";
import type { DataGridFeatures } from "#lib/table-features.ts";
import ColumnHeader from "./data-grid-column-header.svelte";
import Pagination from "./data-grid-pagination.svelte";
import RowExpand from "./data-grid-row-expand.svelte";
import RowHandle from "./data-grid-row-handle.svelte";
import RowSelectAll from "./data-grid-row-select-all.svelte";
import RowSelect from "./data-grid-row-select.svelte";
import DataGrid from "./data-grid.svelte";

export type { RowReorder } from "./reorder.svelte.ts";
export {
  dataGridFeatures,
  type DataGridFeatures,
} from "#lib/table-features.ts";

/** A column of a data grid table. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type DataGridColumn<TData extends RowData> = ColumnDef<
  DataGridFeatures,
  TData,
  any
>;

/** A header that sorts its column when pressed, for a column that can sort. */
export function sortHeader(title: string) {
  return <TData extends RowData>({
    column,
  }: HeaderContext<DataGridFeatures, TData, unknown>) =>
    renderComponent(ColumnHeader<TData>, { column, title });
}

/** A leading checkbox column; give the table `enableRowSelection`. */
export function selectColumn<TData extends RowData>(): DataGridColumn<TData> {
  return {
    id: "select",
    header: ({ table }) => renderComponent(RowSelectAll<TData>, { table }),
    cell: ({ row }) => renderComponent(RowSelect<TData>, { row }),
    enableSorting: false,
    enableHiding: false,
    meta: {
      headerTitle: "Select",
      headerClassName: "w-px",
      cellClassName: "w-px",
    },
  };
}

export {
  DataGrid,
  ColumnHeader as DataGridColumnHeader,
  Pagination as DataGridPagination,
  RowExpand as DataGridRowExpand,
  RowHandle as DataGridRowHandle,
  RowSelect as DataGridRowSelect,
  RowSelectAll as DataGridRowSelectAll,
};
