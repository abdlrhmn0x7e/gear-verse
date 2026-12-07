<script lang="ts" generics="TData extends RowData">
  import type { Column, RowData } from "@tanstack/svelte-table";
  import ArrowDown02Icon from "~icons/hugeicons/arrow-down-02";
  import ArrowUp02Icon from "~icons/hugeicons/arrow-up-02";
  import ArrowUpDownIcon from "~icons/hugeicons/arrow-up-down";
  import type { DataGridFeatures } from "#lib/table-features.ts";

  let {
    column,
    title,
  }: { column: Column<DataGridFeatures, TData, unknown>; title: string } =
    $props();

  const sorted = $derived(column.getIsSorted());
</script>

{#if column.getCanSort()}
  <!-- the th carries aria-sort; the button says what a press does next -->
  <button
    type="button"
    class="-ms-2 inline-flex h-7 items-center gap-1 rounded-full px-2 transition-colors duration-150 ease-out outline-none hover:bg-foreground/6 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 data-sorted:text-foreground"
    data-sorted={sorted || undefined}
    onclick={column.getToggleSortingHandler()}
  >
    {title}
    {#if sorted === "asc"}
      <ArrowUp02Icon class="size-3.5" stroke-width="2" />
    {:else if sorted === "desc"}
      <ArrowDown02Icon class="size-3.5" stroke-width="2" />
    {:else}
      <ArrowUpDownIcon class="size-3.5 opacity-60" stroke-width="2" />
    {/if}
  </button>
{:else}
  {title}
{/if}
