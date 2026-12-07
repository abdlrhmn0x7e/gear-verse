<script lang="ts" generics="TData extends RowData">
  import type { Row, RowData } from "@tanstack/svelte-table";
  import { Checkbox } from "#lib/components/ui/checkbox/index.ts";
  import type { DataGridFeatures } from "#lib/table-features.ts";

  let { row }: { row: Row<DataGridFeatures, TData> } = $props();
</script>

<Checkbox
  checked={row.getIsSelected()}
  indeterminate={row.getIsSomeSelected() && !row.getIsSelected()}
  onCheckedChange={(value) => row.toggleSelected(value)}
  aria-label="Select row"
  class="align-[inherit]"
/>
