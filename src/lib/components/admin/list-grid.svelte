<script lang="ts" generics="TData extends RowData">
  import PackageOpenIcon from "~icons/lucide/package-open";
  import type { Row, RowData, SvelteTable } from "@tanstack/svelte-table";
  import {
    DataGrid,
    type RowReorder,
  } from "#lib/components/data-grid/index.ts";
  import * as Empty from "#lib/components/ui/empty/index.ts";
  import { Skeleton } from "#lib/components/ui/skeleton/index.ts";
  import type { DataGridFeatures } from "#lib/table-features.ts";
  import { cn } from "#lib/utils/cn.ts";
  import type { Component, Snippet } from "svelte";
  import ListStat from "./list-stat.svelte";

  /**
   * The admin list look: on a page the grid takes the content region edge to edge and scrolls inside it under a pinned
   * header row, with a stats bar pinned below. Quiet 12px column labels, 42px rows on hairlines, and an empty state in
   * place of the grid when there is nothing to show. "inline" drops the scroller and the stats bar, for a list inside
   * a drawer or dialog.
   */
  let {
    table,
    isLoading = false,
    isFetching = false,
    onRowClick,
    hasNextPage = false,
    onLoadMore,
    empty,
    reorder,
    expanded,
    dense = false,
    variant = "page",
    noun = ["row", "rows"],
    stats,
    class: className,
  }: {
    table: SvelteTable<DataGridFeatures, TData>;
    isLoading?: boolean;
    /** A refetch for new filters: the current rows dim until it lands. */
    isFetching?: boolean;
    onRowClick?: (row: TData) => void;
    /** More rows on the server; `onLoadMore` runs as the end of the list scrolls into view. */
    hasNextPage?: boolean;
    onLoadMore?: () => void;
    empty: { title: string; description?: string; icon?: Component };
    /** Rows that can be dragged into a new order through a `DataGridRowHandle`. */
    reorder?: RowReorder;
    expanded?: Snippet<[Row<DataGridFeatures, TData>]>;
    dense?: boolean;
    variant?: "page" | "inline";
    /** What a row is, singular and plural, for the stats bar's "N in view". */
    noun?: [one: string, other: string];
    /** Stats bar cells after the count: `ListStat`s, an action, pagination. */
    stats?: Snippet;
    class?: string;
  } = $props();

  const count = $derived(table.options.data.length);
  const page = $derived(variant === "page");
  const isEmpty = $derived(!isLoading && count === 0);
  const EmptyIcon = $derived(empty.icon ?? PackageOpenIcon);

  // loads the next page while the end of the list is within a screen of view
  function loadMore(sentinel: HTMLElement) {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting && hasNextPage) onLoadMore?.();
      },
      { rootMargin: "0px 0px 100% 0px" },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }
</script>

{#snippet content()}
  {#if isEmpty}
    <Empty.Root class={page ? "min-h-full py-16" : "border py-16"}>
      <Empty.Header>
        <Empty.Media variant="icon"><EmptyIcon /></Empty.Media>
        <Empty.Title>{empty.title}</Empty.Title>
        {#if empty.description}
          <Empty.Description>{empty.description}</Empty.Description>
        {/if}
      </Empty.Header>
    </Empty.Root>
  {:else}
    <div
      class={cn("transition-opacity", isFetching && !isLoading && "opacity-60")}
    >
      <!-- on a page the scroller below clips and scrolls both ways; a clipping box here would be what the pinned
           header row sticks to -->
      <DataGrid
        {table}
        {isLoading}
        {onRowClick}
        {dense}
        {reorder}
        {expanded}
        class={page ? "overflow-visible" : "overflow-x-auto"}
        classes={{
          header: cn(
            "[&_th]:h-[38px] [&_th]:text-xs [&_th]:font-normal [&_th]:whitespace-nowrap [&_th]:text-muted-foreground",
            page &&
              "[&_th]:sticky [&_th]:top-0 [&_th]:z-10 [&_th]:border-t [&_th]:bg-background",
          ),
          body: "[&_td]:h-[42px] [&_td]:py-1 [&_td]:whitespace-nowrap [&>tr:last-child>td]:border-b",
          bodyRow:
            "transition-[background-color,color] duration-150 ease-out hover:bg-card/60 data-[state=selected]:bg-card",
        }}
      />
      {#if onLoadMore && hasNextPage}
        <div {@attach loadMore} class="flex h-12 items-center justify-center">
          <Skeleton class="h-3 w-24" />
        </div>
      {/if}
    </div>
  {/if}
{/snippet}

{#if page}
  <div class={cn("flex min-h-0 flex-1 flex-col", className)}>
    <!-- a form's save bar floats over the list's end; the padding lets the last rows scroll clear of it -->
    <div
      class="min-h-0 flex-1 overflow-auto overscroll-contain [form:has([data-slot=save-bar])_&]:pb-20"
    >
      {@render content()}
    </div>
    <!-- never narrower than its words: on a phone the bar scrolls sideways rather than cutting them off -->
    <div
      class="no-scrollbar grid shrink-0 auto-cols-[minmax(max-content,1fr)] grid-flow-col gap-px overflow-x-auto border-t bg-border"
    >
      {#if isLoading}
        <ListStat><Skeleton class="h-3 w-24" /></ListStat>
      {:else}
        <ListStat
          value="{count}{hasNextPage ? '+' : ''}"
          label="{count === 1 && !hasNextPage ? noun[0] : noun[1]} in view"
        />
        {@render stats?.()}
      {/if}
    </div>
  </div>
{:else}
  <div class={className}>{@render content()}</div>
{/if}
