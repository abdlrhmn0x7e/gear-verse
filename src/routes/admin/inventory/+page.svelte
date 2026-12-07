<script lang="ts">
  import {
    createInfiniteQuery,
    createMutation,
    keepPreviousData,
    useQueryClient,
  } from "@tanstack/svelte-query";
  import {
    createTable,
    renderSnippet,
    type ExpandedState,
    type Row,
    type SvelteTable,
  } from "@tanstack/svelte-table";
  import { SvelteMap } from "svelte/reactivity";
  import ArrowDown01Icon from "~icons/hugeicons/arrow-down-01";
  import { inventoryQuery } from "#lib/admin/list-queries.ts";
  import ListGrid from "#lib/components/admin/list-grid.svelte";
  import ListStat from "#lib/components/admin/list-stat.svelte";
  import PageLayout from "#lib/components/admin/page-layout.svelte";
  import SaveBar from "#lib/components/admin/save-bar.svelte";
  import SearchInput from "#lib/components/admin/search-input.svelte";
  import {
    dataGridFeatures,
    DataGridRowExpand,
    type DataGridColumn,
    type DataGridFeatures,
  } from "#lib/components/data-grid/index.ts";
  import ImageWithFallback from "#lib/components/image-with-fallback.svelte";
  import { Badge } from "#lib/components/ui/badge/index.ts";
  import { NumberInput } from "#lib/components/ui/input/index.ts";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import { queryState } from "#lib/query-state.svelte.ts";
  import {
    updateManyInventoryItemsInputSchema,
    type UpdateManyInventoryItemsInput,
  } from "#lib/schemas/entities/inventory-item.ts";
  import { trpc } from "#lib/trpc.ts";
  import { cn } from "#lib/utils/cn.ts";
  import {
    groupStatus,
    inventoryInput,
    inventoryKey,
    pluralVariants,
    stockStatus,
    toInventoryTree,
    type InventoryItemNode,
    type InventoryNode,
    type StockStatus,
  } from "./inventory.ts";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  const FORM_ID = "inventory-form";
  // Per depth, so a variant's thumbnail lines up under its product's title.
  const VARIANT_INDENT = 64;

  const queryClient = useQueryClient();
  const params = queryState(inventoryQuery);
  const input = $derived(inventoryInput(params));

  const inventory = createInfiniteQuery(() => ({
    queryKey: inventoryKey(input),
    queryFn: ({ pageParam }) =>
      trpc.admin.inventoryItems.queries.getPage.query({
        ...input,
        cursor: pageParam,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    // the server's first page serves the search it loaded it for
    initialData:
      JSON.stringify(input) === JSON.stringify(data.input)
        ? { pages: [data.page], pageParams: [undefined] }
        : undefined,
    placeholderData: keepPreviousData,
  }));
  const tree = $derived(
    toInventoryTree(inventory.data?.pages.flatMap((page) => page.data) ?? []),
  );

  // The box shows each keystroke; the search reaches the URL and the server once typing pauses for half a second.
  let search = $derived(params.inventorySearch ?? "");
  let searchTimer: ReturnType<typeof setTimeout> | undefined;
  function onSearch() {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(
      () => params.set({ inventorySearch: search || null }, { replace: true }),
      500,
    );
  }

  /*
   * The stock form. Quantities typed but not saved live here by item id, so a search, the next page or a refetch
   * keeps every edit to a row that is still loaded. A save sends only the rows that changed, so
   * stock an order moved in the meantime is left alone everywhere else.
   */
  // empty is `null` here, as the number input reports it, so a half-typed "-" isn't written back over
  const edits = new SvelteMap<number, number | null>();
  // after a save fails validation, rows check again as they change
  let validated = $state(false);

  const typed = (node: InventoryItemNode) =>
    edits.has(node.item.id) ? edits.get(node.item.id)! : node.item.quantity;
  /** The quantity on screen; `undefined` when the box is empty. */
  const quantityOf = (node: InventoryItemNode) => typed(node) ?? undefined;
  const isEdited = (node: InventoryItemNode) =>
    edits.has(node.item.id) && quantityOf(node) !== node.item.quantity;

  const itemNodes = $derived(
    tree.nodes.flatMap((node) =>
      node.kind === "group" ? node.variants : [node],
    ),
  );
  const unsaved = $derived(itemNodes.filter(isEdited).length);

  const formValues = () => ({
    inventory: itemNodes.map((node) => ({
      id: node.item.id,
      quantity: quantityOf(node),
    })),
  });
  // the rows that fail the procedure's own schema: no number, or below zero
  const invalid = $derived.by(() => {
    if (!validated) return new Set<number>();
    const result = updateManyInventoryItemsInputSchema.safeParse(formValues());
    return new Set(
      result.error?.issues.map(
        (issue) => itemNodes[issue.path[1] as number]?.item.id,
      ),
    );
  });

  const updateMany = createMutation(() => ({
    mutationFn: (input: UpdateManyInventoryItemsInput) =>
      trpc.admin.inventoryItems.mutations.updateMany.mutate(input),
    onSuccess: async (_, input) => {
      toast.success("Inventory updated successfully");
      await queryClient.invalidateQueries({
        queryKey: ["admin", "inventoryItems"],
      });
      // the refetched rows now hold what was saved; an edit typed since stays
      for (const row of input.inventory) {
        if (edits.get(row.id) === row.quantity) edits.delete(row.id);
      }
    },
    onError: (error) => {
      // not saved: the edits stay for another try
      toast.error(error.message || "Couldn't save the inventory");
    },
  }));

  function save(event: SubmitEvent) {
    event.preventDefault();
    // Enter in a quantity field submits too; one save at a time
    if (updateMany.isPending) return;
    const result = updateManyInventoryItemsInputSchema.safeParse(formValues());
    if (!result.success) {
      validated = true;
      return;
    }
    const saved = new Map(
      itemNodes.map((node) => [node.item.id, node.item.quantity]),
    );
    const changed = result.data.inventory.filter(
      (row) => row.quantity !== saved.get(row.id),
    );
    if (changed.length === 0) {
      discard();
      return;
    }
    updateMany.mutate({ inventory: changed });
  }

  function discard() {
    edits.clear();
    validated = false;
  }

  // open groups stay open as pages load and after a save's refetch
  let expanded = $state<ExpandedState>({});

  const columns: DataGridColumn<InventoryNode>[] = [
    {
      id: "itemId",
      header: "Item No.",
      cell: ({ row }) =>
        row.original.kind === "item" ? `# ${row.original.item.id}` : "",
      meta: {
        headerClassName: "hidden sm:table-cell",
        cellClassName:
          "hidden text-muted-foreground tabular-nums sm:table-cell",
      },
    },
    {
      id: "title",
      header: ({ table }) => renderSnippet(titleHeader, table),
      cell: ({ row }) => renderSnippet(titleCell, row),
      // max-w-0 lets the title truncate instead of widening the table
      meta: {
        headerTitle: "Product",
        headerClassName: "w-full",
        cellClassName: "max-w-0 min-w-64",
      },
    },
    {
      id: "quantity",
      header: "Available",
      cell: ({ row }) => renderSnippet(quantityCell, row),
      meta: { headerClassName: "min-w-32", cellClassName: "w-36" },
    },
    {
      id: "status",
      header: "Status",
      cell: ({ row }) => renderSnippet(statusCell, row.original),
      // wide enough for the widest badge and its note, so a status that changes while typing never resizes the column
      meta: {
        headerClassName: "w-56 min-w-56",
        cellClassName: "w-56 min-w-56",
      },
    },
  ];

  const table = createTable({
    features: dataGridFeatures,
    columns,
    get data() {
      return tree.nodes;
    },
    getRowId: (node) => node.key,
    getSubRows: (node) => (node.kind === "group" ? node.variants : undefined),
    state: {
      get expanded() {
        return expanded;
      },
    },
    onExpandedChange: (updater) => {
      expanded = typeof updater === "function" ? updater(expanded) : updater;
    },
    autoResetExpanded: false,
    // the server pages the list and the grid shows every loaded row, in the server's order
    manualPagination: true,
    manualSorting: true,
  });

  // every stock row loaded, by its saved quantity
  const savedStatuses = $derived(
    itemNodes.map((node) => stockStatus(node.item.quantity).variant),
  );
</script>

{#snippet titleHeader(table: SvelteTable<DataGridFeatures, InventoryNode>)}
  {@const all = table.getIsAllRowsExpanded()}
  <div class="flex items-center gap-3">
    {#if table.getCanSomeRowsExpand()}
      <button
        type="button"
        aria-expanded={all}
        aria-label={all ? "Collapse all" : "Expand all"}
        onclick={() => table.toggleAllRowsExpanded()}
        class="inline-flex size-7 shrink-0 items-center justify-center rounded-full transition-colors hover:text-foreground"
      >
        <ArrowDown01Icon
          stroke-width="2"
          class="size-4 transition-transform duration-200 in-aria-[expanded=false]:-rotate-90"
        />
      </button>
    {:else}
      <span aria-hidden="true" class="size-7 shrink-0"></span>
    {/if}
    Product
  </div>
{/snippet}

{#snippet titleCell(row: Row<DataGridFeatures, InventoryNode>)}
  {@const node = row.original}
  {@const isVariant = row.depth > 0}
  {@const variantId = node.kind === "item" && node.item.productVariantId}
  <div class="flex items-center gap-3">
    {#if node.kind === "group" || isVariant}
      <span
        class="inline-flex shrink-0 items-center"
        style:padding-inline-start="{row.depth * VARIANT_INDENT}px"
      >
        <DataGridRowExpand {row} />
      </span>
    {:else}
      <!-- the toggle's width, so every product's thumbnail lines up -->
      <span aria-hidden="true" class="size-7 shrink-0"></span>
    {/if}
    <ImageWithFallback
      src={node.thumbnailUrl}
      alt={node.title}
      class={cn(
        "shrink-0 text-muted-foreground [&>svg]:size-1/2",
        isVariant ? "size-7" : "size-8",
      )}
      width={isVariant ? 28 : 32}
      height={isVariant ? 28 : 32}
    />
    <div class="min-w-0 text-sm">
      <a
        href="/admin/products/{node.productId}{variantId
          ? `/variants/${variantId}`
          : ''}"
        class="block truncate font-medium underline-offset-4 hover:underline"
      >
        {node.title}
      </a>
      {#if !isVariant}
        <p class="truncate text-xs text-muted-foreground">
          {node.kind === "group"
            ? pluralVariants(
                node.variants.filter((v) => v.item.productVariantId).length,
              )
            : "No variants"}
        </p>
      {/if}
    </div>
  </div>
{/snippet}

{#snippet quantityCell(row: Row<DataGridFeatures, InventoryNode>)}
  {@const node = row.original}
  {#if node.kind === "group"}
    <span class="text-sm text-muted-foreground tabular-nums">
      {node.variants.reduce((sum, v) => sum + (quantityOf(v) ?? 0), 0)}
    </span>
  {:else}
    {@const label = [row.getParentRow()?.original.title, node.title]
      .filter(Boolean)
      .join(" ")}
    <NumberInput
      name="inventory.{node.item.id}.quantity"
      min={0}
      aria-label="Available stock of {label}"
      aria-invalid={invalid.has(node.item.id) || undefined}
      placeholder="0"
      class="w-32 [&_input]:h-8 [&_input]:tabular-nums"
      bind:value={
        () => typed(node), (value) => edits.set(node.item.id, value ?? null)
      }
    />
  {/if}
{/snippet}

{#snippet statusBadge(status: StockStatus, note: string, showNote: boolean)}
  <div class="flex items-center gap-2">
    <Badge variant={status.variant}>
      <status.icon />
      {status.label}
    </Badge>
    <span
      aria-hidden={!showNote}
      class={cn(
        "text-xs text-muted-foreground tabular-nums transition-opacity duration-150",
        !showNote && "opacity-0",
      )}
    >
      {note}
    </span>
  </div>
{/snippet}

{#snippet statusCell(node: InventoryNode)}
  {#if node.kind === "group"}
    <!-- edits inside a collapsed group still show here -->
    {@const count = node.variants.filter(
      (v) => quantityOf(v) !== undefined && isEdited(v),
    ).length}
    {@render statusBadge(
      groupStatus(node.variants.map(quantityOf)),
      `${count} unsaved`,
      count > 0,
    )}
  {:else}
    <!-- follows the quantity being typed, so the badge previews the save -->
    {@const quantity = quantityOf(node)}
    {@render statusBadge(
      stockStatus(quantity),
      `was ${node.item.quantity}`,
      quantity !== undefined && quantity !== node.item.quantity,
    )}
  {/if}
{/snippet}

<PageLayout title="Inventory" contentWidth="table">
  {#snippet toolbar()}
    <SearchInput
      bind:value={search}
      oninput={onSearch}
      placeholder="Search by product name"
      aria-label="Search inventory"
      class="w-full sm:w-72"
    />
  {/snippet}

  <form
    id={FORM_ID}
    class="flex min-h-0 flex-1 flex-col"
    novalidate
    onsubmit={save}
  >
    <ListGrid
      {table}
      isLoading={inventory.isPending}
      isFetching={inventory.isFetching && !inventory.isFetchingNextPage}
      hasNextPage={inventory.hasNextPage}
      onLoadMore={() => inventory.fetchNextPage()}
      noun={["product", "products"]}
      onRowClick={(node) => {
        if (node.kind === "group") table.getRow(node.key).toggleExpanded();
      }}
      class="[&_tbody_tr:not(:has(button[aria-expanded]))]:cursor-auto"
      empty={params.inventorySearch
        ? {
            title: "No items match this search",
            description: "Try a different product name.",
          }
        : {
            title: "No Items Found.",
            description: "What a shame get your ass to work and create some",
          }}
    >
      {#snippet stats()}
        <ListStat value={savedStatuses.length} label="stock rows" />
        <ListStat
          value={savedStatuses.filter((status) => status === "error").length}
          label="out of stock"
        />
        <ListStat
          value={savedStatuses.filter((status) => status === "warning").length}
          label="low stock"
        />
      {/snippet}
    </ListGrid>

    <!-- floats over the list's last rows, clear of its stats bar, as the list scrolls itself -->
    <SaveBar
      form={FORM_ID}
      visible={unsaved > 0 || updateMany.isPending}
      saving={updateMany.isPending}
      label={unsaved === 1
        ? "1 unsaved stock change"
        : unsaved > 1
          ? `${unsaved} unsaved stock changes`
          : "Unsaved changes"}
      onDiscard={discard}
      class="absolute inset-x-0 bottom-12 px-4"
    />
  </form>
</PageLayout>
