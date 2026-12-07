<script lang="ts">
  import ChevronRightIcon from "~icons/lucide/chevron-right";
  import PlusIcon from "~icons/lucide/plus";
  import PowerOffIcon from "~icons/lucide/power-off";
  import RadioTowerIcon from "~icons/lucide/radio-tower";
  import Trash2Icon from "~icons/lucide/trash-2";
  import {
    createInfiniteQuery,
    createMutation,
    createQuery,
    keepPreviousData,
    useQueryClient,
  } from "@tanstack/svelte-query";
  import {
    createTable,
    renderComponent,
    renderSnippet,
    type RowSelectionState,
    type Updater,
  } from "@tanstack/svelte-table";
  import { productsQuery } from "#lib/admin/list-queries.ts";
  import { createProductPins } from "#lib/admin/products/pins.svelte.ts";
  import {
    PRODUCTS_PAGE_SIZE,
    pagesKey,
    pinnedKey,
    productsFilters,
    type ProductRow,
  } from "#lib/admin/products/products.ts";
  import { arabicStatus } from "#lib/arabic.ts";
  import ArabicStatusBadge from "#lib/components/admin/arabic-status-badge.svelte";
  import ConfirmDialog from "#lib/components/admin/confirm-dialog.svelte";
  import ListGrid from "#lib/components/admin/list-grid.svelte";
  import ListStat from "#lib/components/admin/list-stat.svelte";
  import PageLayout from "#lib/components/admin/page-layout.svelte";
  import DeleteProductDialog from "#lib/components/admin/products/delete-product-dialog.svelte";
  import PublishProductDialog from "#lib/components/admin/products/publish-product-dialog.svelte";
  import {
    dataGridFeatures,
    DataGridRowHandle,
    selectColumn,
    type DataGridColumn,
    type RowReorder,
  } from "#lib/components/data-grid/index.ts";
  import ImageWithFallback from "#lib/components/image-with-fallback.svelte";
  import { Badge } from "#lib/components/ui/badge/index.ts";
  import { Button, buttonVariants } from "#lib/components/ui/button/index.ts";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import { iconsMap } from "#lib/icons-map.ts";
  import { queryState } from "#lib/query-state.svelte.ts";
  import { trpc } from "#lib/trpc.ts";
  import ProductActions from "./product-actions.svelte";
  import ProductDrawer from "./product-drawer.svelte";
  import ProductsFilters from "./products-filters.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  const queryClient = useQueryClient();
  const params = queryState(productsQuery);
  const filters = $derived(productsFilters(params));
  // the server's rows serve the filters it loaded them for
  const loaded = $derived(
    JSON.stringify(filters) === JSON.stringify(data.filters),
  );

  const pinned = createQuery(() => ({
    queryKey: pinnedKey(filters),
    queryFn: () =>
      trpc.admin.products.queries.getPinned.query({ filters }),
    initialData: loaded ? data.pinned : undefined,
    placeholderData: keepPreviousData,
  }));
  const pages = createInfiniteQuery(() => ({
    queryKey: pagesKey(filters),
    queryFn: ({ pageParam }) =>
      trpc.admin.products.queries.getPage.query({
        pageSize: PRODUCTS_PAGE_SIZE,
        filters,
        cursor: pageParam,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    initialData:
      loaded && data.firstPage
        ? { pages: [data.firstPage], pageParams: [undefined] }
        : undefined,
    placeholderData: keepPreviousData,
  }));

  const pinnedRows = $derived(pinned.data ?? []);
  const pageRows = $derived(pages.data?.pages.flatMap((page) => page.data) ?? []);
  // the pinned products lead the list, in the order the home page shows them
  const rows = $derived([...pinnedRows, ...pageRows]);
  const pins = createProductPins();

  const filtered = $derived(
    [
      params.title,
      params.brands?.length,
      params.categories?.length,
      params.arabic?.length,
    ].some(Boolean),
  );

  // a filtered list shows only some products, so there's no whole order to drag
  const reorder = $derived.by((): RowReorder | undefined => {
    if (filtered) return undefined;
    const pinnedIds = pinnedRows.map((row) => String(row.id));
    const unpinnedIds = pageRows.map((row) => String(row.id));
    const pinnedSet = new Set(pinnedIds);
    return {
      ids: [...pinnedIds, ...unpinnedIds],
      // a row moves within its own group only
      canMove: (active, over) => pinnedSet.has(active) === pinnedSet.has(over),
      onMove: (active, over) => {
        const ids = pinnedSet.has(active) ? pinnedIds : unpinnedIds;
        const next = [...ids];
        const [moved] = next.splice(ids.indexOf(active), 1);
        next.splice(ids.indexOf(over), 0, moved!);
        if (pinnedSet.has(active)) pins.reorder(next.map(Number));
        else pins.reorderStore(next.map(Number));
      },
    };
  });

  let rowSelection = $state<RowSelectionState>({});
  const selectedIds = $derived(
    Object.keys(rowSelection)
      .filter((id) => rowSelection[id])
      .map(Number),
  );

  // one dialog of each kind for every row; the product stays set while they close
  let selected = $state<ProductRow | null>(null);
  let dialog = $state<"publish" | "delete" | "bulk-delete" | null>(null);
  const openDialog = (product: ProductRow, kind: "publish" | "delete") => {
    selected = product;
    dialog = kind;
  };
  const dialogOpen = (kind: NonNullable<typeof dialog>) => ({
    get: () => dialog === kind,
    set: (open: boolean) => (dialog = open ? kind : null),
  });
  const publishOpen = dialogOpen("publish");
  const deleteOpen = dialogOpen("delete");
  const bulkOpen = dialogOpen("bulk-delete");

  const bulkDelete = createMutation(() => ({
    mutationFn: (input: { ids: number[] }) =>
      trpc.admin.products.mutations.bulkDelete.mutate(input),
    onSuccess: (deleted) => {
      const deletedIds = deleted?.map((product) => product.id) ?? [];
      toast.success(
        deletedIds.length === 1
          ? "Deleted 1 product"
          : `Deleted ${deletedIds.length} products`,
      );
      dialog = null;
      rowSelection = {};
      if (params.id && deletedIds.includes(params.id)) {
        void params.set({ id: null, slug: null });
      }
      void queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
    },
    onError: (error) =>
      toast.error(error.message || "Couldn't delete the products"),
  }));

  const columns: DataGridColumn<ProductRow>[] = [
    {
      id: "reorder",
      header: "",
      cell: ({ row }) =>
        renderComponent(DataGridRowHandle<ProductRow>, {
          row,
          disabledLabel: "Clear the filters to reorder",
        }),
      enableSorting: false,
      enableHiding: false,
      meta: { headerTitle: "Reorder", headerClassName: "w-10" },
    },
    selectColumn<ProductRow>(),
    {
      accessorKey: "id",
      header: "Product No.",
      cell: ({ row }) => renderSnippet(idCell, row.original),
      enableSorting: false,
    },
    {
      accessorKey: "title",
      header: "Product",
      cell: ({ row }) => renderSnippet(titleCell, row.original),
      enableSorting: false,
      // max-w-0 lets the title truncate instead of widening the table
      meta: { headerClassName: "w-full", cellClassName: "max-w-0 min-w-64" },
    },
    {
      accessorKey: "brand",
      header: "Brand",
      cell: ({ row }) => renderSnippet(brandCell, row.original),
      enableSorting: false,
      meta: {
        headerClassName: "hidden md:table-cell",
        cellClassName: "hidden md:table-cell",
      },
    },
    {
      accessorKey: "published",
      header: "Published",
      cell: ({ row }) => renderSnippet(publishedCell, row.original),
      enableSorting: false,
      meta: {
        headerClassName: "hidden sm:table-cell",
        cellClassName: "hidden sm:table-cell",
      },
    },
    {
      id: "arabic",
      header: "Arabic",
      cell: ({ row }) =>
        renderComponent(ArabicStatusBadge, {
          status: arabicStatus([row.original.hasArabic], row.original.arReviewed),
        }),
      enableSorting: false,
      meta: {
        headerClassName: "hidden sm:table-cell",
        cellClassName: "hidden sm:table-cell",
      },
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) =>
        renderComponent(ProductActions, {
          product: row.original,
          onPin: () =>
            row.original.pinnedPosition !== null
              ? pins.unpin(row.original.id)
              : pins.pin(row.original.id),
          onPublish: () => openDialog(row.original, "publish"),
          onDelete: () => openDialog(row.original, "delete"),
        }),
      enableSorting: false,
      meta: { headerTitle: "Actions", cellClassName: "text-right" },
    },
  ];

  const table = createTable({
    features: dataGridFeatures,
    columns,
    get data() {
      return rows;
    },
    getRowId: (row) => row.id.toString(),
    enableRowSelection: true,
    manualPagination: true,
    manualSorting: true,
    state: {
      get rowSelection() {
        return rowSelection;
      },
    },
    onRowSelectionChange: (updater: Updater<RowSelectionState>) => {
      rowSelection =
        typeof updater === "function" ? updater(rowSelection) : updater;
    },
  });
</script>

{#snippet idCell(product: ProductRow)}
  <!-- a real link, so the product can open in a new tab; the row itself opens the product drawer -->
  <a
    href="/admin/products/{product.id}"
    class={buttonVariants({ variant: "link", class: "h-auto p-0" })}
  >
    # {product.id}
  </a>
{/snippet}

{#snippet titleCell(product: ProductRow)}
  {@const ParentIcon = product.category.parent
    ? iconsMap.get(product.category.parent.icon)
    : null}
  {@const CategoryIcon = iconsMap.get(product.category.icon)}
  <div class="flex items-center gap-3">
    <ImageWithFallback
      src={product.thumbnail?.url}
      alt={product.title ?? "Product Thumbnail"}
      class="size-8 shrink-0 bg-white"
      width={32}
      height={32}
    />
    <div
      class="min-w-0 text-xs text-muted-foreground [&_svg]:size-3.5 [&_svg]:shrink-0"
    >
      <p class="truncate text-sm font-medium text-foreground">
        {product.title}
      </p>
      <div class="flex items-center gap-1">
        {#if product.category.parent}
          {#if ParentIcon}<ParentIcon />{/if}
          <p class="text-muted-foreground">{product.category.parent.name}</p>
          <ChevronRightIcon />
        {/if}
        {#if CategoryIcon}<CategoryIcon />{/if}
        <p class="text-muted-foreground">{product.category.name}</p>
      </div>
    </div>
  </div>
{/snippet}

{#snippet brandCell(product: ProductRow)}
  <div class="flex items-center gap-2">
    <ImageWithFallback
      src={product.brand.logo?.url}
      alt={product.brand.name ?? "Brand Logo"}
      width={24}
      height={24}
      class="size-5 rounded-sm"
    />
    <span class="text-sm">{product.brand.name}</span>
  </div>
{/snippet}

{#snippet publishedCell(product: ProductRow)}
  {#if product.published}
    <Badge variant="success"><RadioTowerIcon />WE R LIVE BABY</Badge>
  {:else}
    <Badge variant="error"><PowerOffIcon />Get your shit together</Badge>
  {/if}
{/snippet}

<PageLayout
  title="Products Overview"
  description="Manage your products and their information"
  contentWidth="table"
>
  {#snippet toolbar()}
    <ProductsFilters {params} />
  {/snippet}
  {#snippet actions()}
    <a href="/admin/products/new" class={buttonVariants()}>
      <PlusIcon data-icon="inline-start" />
      Add Product
    </a>
  {/snippet}

  <ListGrid
    {table}
    isLoading={pages.isPending || pinned.isPending}
    isFetching={pages.isFetching || pinned.isFetching}
    onRowClick={(product) =>
      params.set({ id: product.id, slug: product.slug }, { shallow: false })}
    hasNextPage={pages.hasNextPage}
    onLoadMore={() => void pages.fetchNextPage()}
    {reorder}
    noun={["product", "products"]}
    empty={filtered
      ? {
          title: "No products match these filters",
          description: "Try a different title, brand or category.",
        }
      : {
          title: "No Products Found.",
          description: "What a shame get your ass to work and create some",
        }}
  >
    {#snippet stats()}
      <ListStat value={pinnedRows.length} label="pinned to the home page" />
      {#if selectedIds.length > 0}
        <ListStat value={selectedIds.length} label="selected">
          <Button
            variant="destructive-ghost"
            size="xs"
            class="ms-auto"
            onclick={() => (dialog = "bulk-delete")}
          >
            <Trash2Icon data-icon="inline-start" />
            Delete
          </Button>
        </ListStat>
      {/if}
    {/snippet}
  </ListGrid>

  <ProductDrawer {params} summary={data.summary} />

  <PublishProductDialog
    id={selected?.id ?? null}
    published={selected?.published ?? false}
    bind:open={publishOpen.get, publishOpen.set}
  />
  <DeleteProductDialog
    id={selected?.id ?? null}
    bind:open={deleteOpen.get, deleteOpen.set}
  />
  <ConfirmDialog
    bind:open={bulkOpen.get, bulkOpen.set}
    title="Delete selected products?"
    description="This action cannot be undone. This will permanently delete {selectedIds.length ===
    1
      ? 'the selected product'
      : `${selectedIds.length} products`} and remove their data from our servers."
    confirmLabel={bulkDelete.isPending ? "Deleting..." : "Delete"}
    confirmIcon={Trash2Icon}
    pending={bulkDelete.isPending}
    disabled={selectedIds.length === 0}
    onConfirm={() => bulkDelete.mutate({ ids: selectedIds })}
  />
</PageLayout>
