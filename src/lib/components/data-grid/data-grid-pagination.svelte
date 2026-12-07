<script lang="ts" generics="TData extends RowData">
  import type { RowData, SvelteTable } from "@tanstack/svelte-table";
  import ArrowLeft01Icon from "~icons/hugeicons/arrow-left-01";
  import ArrowRight01Icon from "~icons/hugeicons/arrow-right-01";
  import { Button } from "#lib/components/ui/button/index.ts";
  import type { DataGridFeatures } from "#lib/table-features.ts";

  let { table }: { table: SvelteTable<DataGridFeatures, TData> } = $props();

  const pageCount = $derived(Math.max(table.getPageCount(), 1));
  const pageIndex = $derived(table.atoms.pagination.get().pageIndex);
</script>

<nav aria-label="Pagination" class="flex items-center gap-1">
  <Button
    variant="ghost"
    size="icon-xs"
    aria-label="Previous page"
    disabled={!table.getCanPreviousPage()}
    onclick={() => table.previousPage()}
  >
    <ArrowLeft01Icon stroke-width="2" class="rtl:rotate-180" />
  </Button>
  <span class="tabular-nums">Page {pageIndex + 1} of {pageCount}</span>
  <Button
    variant="ghost"
    size="icon-xs"
    aria-label="Next page"
    disabled={!table.getCanNextPage()}
    onclick={() => table.nextPage()}
  >
    <ArrowRight01Icon stroke-width="2" class="rtl:rotate-180" />
  </Button>
</nav>
