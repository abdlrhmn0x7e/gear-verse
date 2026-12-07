<script lang="ts">
  import TargetIcon from "~icons/lucide/target";
  import { createQuery } from "@tanstack/svelte-query";
  import { createTable, renderComponent } from "@tanstack/svelte-table";
  import { urlListState } from "#lib/admin/list-table.svelte.ts";
  import ListGrid from "#lib/components/admin/list-grid.svelte";
  import ListStat from "#lib/components/admin/list-stat.svelte";
  import PageLayout from "#lib/components/admin/page-layout.svelte";
  import SearchInput from "#lib/components/admin/search-input.svelte";
  import {
    dataGridFeatures,
    DataGridPagination,
    sortHeader,
    type DataGridColumn,
  } from "#lib/components/data-grid/index.ts";
  import { queryState } from "#lib/query-state.svelte.ts";
  import { trpc } from "#lib/trpc.ts";
  import AddBrandDrawer from "./add-brand-drawer.svelte";
  import BrandActions from "./brand-actions.svelte";
  import BrandCell from "./brand-cell.svelte";
  import DeleteBrandDialog from "./delete-brand-dialog.svelte";
  import EditBrandDrawer from "./edit-brand-drawer.svelte";
  import {
    brandsInput,
    brandsKey,
    brandsQuery,
    type BrandRow,
  } from "./brands.ts";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  const params = queryState(brandsQuery);

  const brands = createQuery(() => ({
    queryKey: brandsKey,
    queryFn: () => trpc.admin.brands.queries.getPage.query(brandsInput),
    initialData: data.brands,
  }));

  // the box shows each keystroke and the URL follows once typing pauses; Back puts the URL's search back in the box
  let search = $derived(params.q);
  const needle = $derived(params.q.trim().toLowerCase());
  const rows = $derived(
    (brands.data?.data ?? []).filter(
      (brand) =>
        !needle ||
        brand.name.toLowerCase().includes(needle) ||
        brand.slug.includes(needle),
    ),
  );

  // one drawer and one dialog for every row; the brand stays set while they close
  let selected = $state<BrandRow | null>(null);
  let dialog = $state<"edit" | "delete" | null>(null);
  const openDialog = (brand: BrandRow, kind: "edit" | "delete") => {
    selected = brand;
    dialog = kind;
  };

  const columns: DataGridColumn<BrandRow>[] = [
    {
      accessorKey: "name",
      header: sortHeader("Brand"),
      cell: ({ row }) => renderComponent(BrandCell, { brand: row.original }),
      meta: { headerTitle: "Brand", headerClassName: "w-full" },
    },
    {
      accessorKey: "slug",
      header: sortHeader("Slug"),
      cell: ({ row }) => row.original.slug,
      meta: {
        headerTitle: "Slug",
        headerClassName: "hidden md:table-cell",
        cellClassName:
          "hidden font-mono text-xs text-muted-foreground md:table-cell",
      },
    },
    {
      accessorKey: "productCount",
      header: sortHeader("Products"),
      meta: {
        headerTitle: "Products",
        headerClassName: "text-end",
        cellClassName: "text-end tabular-nums",
      },
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) =>
        renderComponent(BrandActions, {
          brand: row.original,
          onEdit: () => openDialog(row.original, "edit"),
          onDelete: () => openDialog(row.original, "delete"),
        }),
      enableSorting: false,
      meta: { headerTitle: "Actions", cellClassName: "text-end" },
    },
  ];

  const table = createTable({
    features: dataGridFeatures,
    columns,
    get data() {
      return rows;
    },
    getRowId: (row) => String(row.id),
    ...urlListState(params),
  });

  const productTotal = $derived(
    rows.reduce((sum, brand) => sum + brand.productCount, 0),
  );
</script>

<PageLayout title="Brands" contentWidth="table">
  {#snippet toolbar()}
    <SearchInput
      bind:value={search}
      oninput={() =>
        params.set({ q: search, page: null }, { debounce: 300, replace: true })}
      placeholder="Search brands..."
      aria-label="Search brands"
      class="w-full sm:w-72"
    />
  {/snippet}
  {#snippet actions()}
    <AddBrandDrawer />
  {/snippet}

  <ListGrid
    {table}
    isFetching={brands.isFetching}
    noun={["brand", "brands"]}
    empty={params.q
      ? {
          title: "No brands match",
          description: `Nothing matches "${params.q}".`,
        }
      : {
          title: "No brands yet",
          description: "Add a brand to use it when creating products.",
          icon: TargetIcon,
        }}
  >
    {#snippet stats()}
      <ListStat value={productTotal} label="products across them" />
      <ListStat><DataGridPagination {table} /></ListStat>
    {/snippet}
  </ListGrid>

  <EditBrandDrawer
    brand={selected}
    bind:open={
      () => dialog === "edit", (open) => (dialog = open ? "edit" : null)
    }
  />
  <DeleteBrandDialog
    brand={selected}
    bind:open={
      () => dialog === "delete", (open) => (dialog = open ? "delete" : null)
    }
  />
</PageLayout>
