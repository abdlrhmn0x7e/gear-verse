<script lang="ts" generics="TData extends RowData">
  import type { RowData, SvelteTable } from "@tanstack/svelte-table";
  import { Checkbox } from "#lib/components/ui/checkbox/index.ts";
  import type { DataGridFeatures } from "#lib/table-features.ts";

  let { table }: { table: SvelteTable<DataGridFeatures, TData> } = $props();

  // v9's "some" means at least one, so the all-selected case is ruled out for the dash
  const all = $derived(table.getIsAllPageRowsSelected());
  const some = $derived(table.getIsSomePageRowsSelected());
</script>

<Checkbox
  checked={all}
  indeterminate={some && !all}
  disabled={table.getRowModel().rows.length === 0}
  onCheckedChange={(value) => table.toggleAllPageRowsSelected(value)}
  aria-label="Select all"
  class="align-[inherit]"
/>
