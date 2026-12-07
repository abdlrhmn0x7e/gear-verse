<script lang="ts" generics="TData extends RowData">
  import type { Row, RowData } from "@tanstack/svelte-table";
  import ArrowDown01Icon from "~icons/hugeicons/arrow-down-01";
  import type { DataGridFeatures } from "#lib/table-features.ts";

  let { row }: { row: Row<DataGridFeatures, TData> } = $props();
</script>

{#if row.getCanExpand()}
  <button
    type="button"
    aria-expanded={row.getIsExpanded()}
    aria-label={row.getIsExpanded() ? "Collapse row" : "Expand row"}
    onclick={() => row.toggleExpanded()}
    class="inline-flex size-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground"
  >
    <ArrowDown01Icon
      class="size-4 transition-transform duration-200 in-aria-[expanded=false]:-rotate-90 rtl:in-aria-[expanded=false]:rotate-90"
      stroke-width="2"
    />
  </button>
{:else}
  <span aria-hidden="true" class="inline-block w-2"></span>
{/if}
