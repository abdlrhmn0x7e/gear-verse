<script lang="ts">
  import CalendarIcon from "~icons/lucide/calendar";
  import ListIcon from "~icons/lucide/list";
  import PlusIcon from "~icons/lucide/plus";
  import {
    createInfiniteQuery,
    createQuery,
    keepPreviousData,
  } from "@tanstack/svelte-query";
  import {
    createTable,
    renderComponent,
    renderSnippet,
  } from "@tanstack/svelte-table";
  import { format } from "date-fns";
  import type { Component } from "svelte";
  import { ordersQuery } from "#lib/admin/list-queries.ts";
  import {
    formatAddressLine,
    formatGovernorate,
  } from "#lib/admin/orders/format.ts";
  import {
    ordersInput,
    ordersKey,
    presetCountsKey,
    type OrderRow,
  } from "#lib/admin/orders/orders.ts";
  import ListGrid from "#lib/components/admin/list-grid.svelte";
  import ListStat from "#lib/components/admin/list-stat.svelte";
  import OrderStatusBadge from "#lib/components/admin/order-status-badge.svelte";
  import { orderStatusMap } from "#lib/components/admin/order-status.ts";
  import NextStatusButton from "#lib/components/admin/orders/next-status-button.svelte";
  import OrderActions from "#lib/components/admin/orders/order-actions.svelte";
  import PageLayout from "#lib/components/admin/page-layout.svelte";
  import PaymentMethodBadge from "#lib/components/admin/payment-method-badge.svelte";
  import SearchInput from "#lib/components/admin/search-input.svelte";
  import WhatsappActions from "#lib/components/admin/whatsapp-actions.svelte";
  import {
    dataGridFeatures,
    type DataGridColumn,
  } from "#lib/components/data-grid/index.ts";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as Tabs from "#lib/components/ui/tabs/index.ts";
  import { debounced } from "#lib/hooks/debounced.svelte.ts";
  import {
    findOrderPreset,
    orderPresets,
    type OrderPresetId,
  } from "#lib/orders/presets.ts";
  import { queryState } from "#lib/query-state.svelte.ts";
  import { trpc } from "#lib/trpc.ts";
  import { formatCurrency } from "#lib/utils/format-currency.ts";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  const params = queryState(ordersQuery);
  // legacy waited for the filters to settle before querying, so typing a search sends one request
  const input = debounced(() => ordersInput(params));

  const orders = createInfiniteQuery(() => ({
    queryKey: ordersKey(input.current),
    queryFn: ({ pageParam }) =>
      trpc.admin.orders.queries.getPage.query({
        ...input.current,
        cursor: pageParam,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    // the server's first page serves the filters it loaded it for
    initialData:
      JSON.stringify(input.current) === JSON.stringify(data.input)
        ? { pages: [data.orders], pageParams: [undefined] }
        : undefined,
    placeholderData: keepPreviousData,
  }));
  const rows = $derived(orders.data?.pages.flatMap((page) => page.data) ?? []);

  const presetCounts = createQuery(() => ({
    queryKey: presetCountsKey,
    queryFn: () => trpc.admin.orders.queries.getPresetCounts.query(),
    initialData: data.presetCounts,
  }));

  let search = $derived(params.search ?? "");
  const filtered = $derived(
    [params.search, params.status, params.placed].some(Boolean),
  );
  const activePreset = $derived(
    findOrderPreset({ status: params.status, placed: params.placed }),
  );

  const presetIcons: Record<OrderPresetId, Component> = {
    all: ListIcon,
    "to-confirm": orderStatusMap.PENDING.icon,
    contacted: orderStatusMap.CONTACTED.icon,
    "to-ship": orderStatusMap.CONFIRMED.icon,
    "out-for-delivery": orderStatusMap.SHIPPED.icon,
    delivered: orderStatusMap.DELIVERED.icon,
    cancelled: orderStatusMap.CANCELLED.icon,
    today: CalendarIcon,
  };

  // the drawers load the first time they're wanted and stay mounted after, so they can animate closed
  const wantsDrawer = $derived(!!(params.orderId ?? params.editId));
  let orderDrawer =
    $state<
      Promise<typeof import("#lib/components/admin/orders/order-drawer.svelte")>
    >();
  let createDrawer =
    $state<Promise<typeof import("./create-order-drawer.svelte")>>();
  $effect(() => {
    if (wantsDrawer)
      orderDrawer ??=
        import("#lib/components/admin/orders/order-drawer.svelte");
  });
  $effect(() => {
    if (params.create) createDrawer ??= import("./create-order-drawer.svelte");
  });

  // one delete dialog for every row; the order stays set while it closes
  let deleting = $state<number | null>(null);
  let deleteOpen = $state(false);
  let deleteDialog =
    $state<
      Promise<
        typeof import("#lib/components/admin/orders/delete-order-dialog.svelte")
      >
    >();
  function confirmDelete(id: number) {
    deleteDialog ??=
      import("#lib/components/admin/orders/delete-order-dialog.svelte");
    deleting = id;
    deleteOpen = true;
  }

  const columns: DataGridColumn<OrderRow>[] = [
    {
      accessorKey: "id",
      header: "Order No.",
      cell: ({ row }) => renderSnippet(idCell, row.original),
    },
    {
      accessorKey: "customerName",
      header: "Customer",
      cell: ({ row }) => renderSnippet(customerCell, row.original),
    },
    {
      id: "address",
      header: "Address",
      cell: ({ row }) => renderSnippet(addressCell, row.original),
      meta: {
        headerClassName: "hidden md:table-cell w-full",
        cellClassName: "hidden md:table-cell",
      },
    },
    {
      accessorKey: "itemCount",
      header: "Items",
      meta: {
        headerClassName: "hidden lg:table-cell text-right",
        cellClassName: "hidden lg:table-cell text-right tabular-nums",
      },
    },
    {
      accessorKey: "totalValue",
      header: "Total",
      cell: ({ row }) => formatCurrency(row.original.totalValue, "en"),
      meta: {
        headerClassName: "text-right",
        cellClassName: "text-right tabular-nums",
      },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) =>
        renderComponent(OrderStatusBadge, { status: row.original.status }),
    },
    {
      accessorKey: "paymentMethod",
      header: "Payment",
      cell: ({ row }) =>
        renderComponent(PaymentMethodBadge, {
          method: row.original.paymentMethod,
        }),
      meta: {
        headerClassName: "hidden sm:table-cell",
        cellClassName: "hidden sm:table-cell",
      },
    },
    {
      accessorKey: "createdAt",
      header: "Ordered At",
      cell: ({ row }) => renderSnippet(createdAtCell, row.original),
      meta: {
        headerClassName: "hidden lg:table-cell",
        cellClassName: "hidden lg:table-cell",
      },
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => renderSnippet(actionsCell, row.original),
      meta: { headerTitle: "Actions", cellClassName: "text-right" },
    },
  ];

  const table = createTable({
    features: dataGridFeatures,
    columns,
    get data() {
      return rows;
    },
    getRowId: (row) => String(row.id),
    // the server pages the list as it scrolls; every loaded row shows
    manualPagination: true,
    manualSorting: true,
  });
</script>

{#snippet idCell(order: OrderRow)}
  <!-- a real link, so the order can open in a new tab; a plain click opens the drawer in place, like the row -->
  <Button
    variant="link"
    class="h-auto p-0"
    href={params.href({ orderId: order.id, editId: null, create: null })}
    data-sveltekit-preload-data={false}
    onclick={(event: MouseEvent) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
        return;
      event.preventDefault();
      void params.set({ orderId: order.id });
    }}
  >
    # {order.id}
  </Button>
{/snippet}

{#snippet customerCell(order: OrderRow)}
  <div class="flex max-w-56 min-w-0 flex-col">
    <span class="truncate" title={order.customerName ?? ""}>
      {order.customerName}
    </span>
    <span class="truncate text-xs text-muted-foreground tabular-nums">
      {order.phoneNumber}
    </span>
  </div>
{/snippet}

{#snippet addressCell(order: OrderRow)}
  {@const parts = order.addressParts}
  {@const area = parts
    ? `${parts.city}, ${formatGovernorate(parts.governorate)}`
    : ""}
  <span class="block max-w-72 truncate" title={area}>{area}</span>
{/snippet}

{#snippet createdAtCell(order: OrderRow)}
  <div class="flex items-center gap-2 text-muted-foreground tabular-nums">
    <CalendarIcon class="size-4" />
    <span>{format(order.createdAt, "dd MMM, HH:mm")}</span>
  </div>
{/snippet}

{#snippet actionsCell(order: OrderRow)}
  <!-- the menu portals out, but a press on its trigger would still open the row's drawer -->
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div
    class="flex items-center justify-end gap-1"
    onclick={(event) => event.stopPropagation()}
  >
    {#if order.confirmation}
      <WhatsappActions confirmation={order.confirmation} size="icon-sm" />
    {/if}
    <NextStatusButton {order} />
    <OrderActions
      id={order.id}
      phoneNumber={order.phoneNumber}
      addressLine={formatAddressLine(order.addressParts)}
      onEdit={() => params.set({ orderId: order.id, editId: order.id })}
      onDelete={() => confirmDelete(order.id)}
    />
  </div>
{/snippet}

<PageLayout title="Orders" contentWidth="table">
  {#snippet toolbar()}
    <SearchInput
      bind:value={search}
      oninput={() =>
        params.set(
          { search: search || null },
          { debounce: 300, replace: true },
        )}
      class="w-full sm:w-72"
      placeholder="Search name, phone or order #"
      aria-label="Search name, phone or order #"
    />
  {/snippet}
  {#snippet actions()}
    <Button onclick={() => params.set({ create: true })}>
      <PlusIcon data-icon="inline-start" />
      Create Order
    </Button>
  {/snippet}

  <!-- picking a view replaces the filters but keeps the search; the list's header row draws the line the active
       underline sits on -->
  <Tabs.Root
    class="shrink-0 [scrollbar-width:none] overflow-x-auto px-3"
    bind:value={
      () => activePreset?.id ?? "",
      (id) => {
        const preset = orderPresets.find((preset) => preset.id === id);
        if (preset) void params.set(preset.filters);
      }
    }
  >
    <Tabs.List
      variant="line"
      aria-label="Order views"
      class="h-10 gap-5 p-0 group-data-horizontal/tabs:h-10"
    >
      {#each orderPresets as preset (preset.id)}
        {@const Icon = presetIcons[preset.id]}
        <Tabs.Trigger
          value={preset.id}
          class="h-full flex-none gap-1.5 rounded-none px-0.5 group-data-horizontal/tabs:after:bottom-0"
        >
          <Icon />
          {preset.label}
          <span class="text-xs text-muted-foreground tabular-nums">
            {presetCounts.data[preset.id]}
          </span>
        </Tabs.Trigger>
      {/each}
    </Tabs.List>
  </Tabs.Root>

  <ListGrid
    {table}
    isLoading={orders.isPending}
    isFetching={orders.isFetching && !orders.isFetchingNextPage}
    onRowClick={(order) => params.set({ orderId: order.id })}
    hasNextPage={orders.hasNextPage}
    onLoadMore={() => void orders.fetchNextPage()}
    noun={["order", "orders"]}
    empty={filtered
      ? {
          title: "No orders match these filters",
          description:
            "Try a different name, phone or order number, or clear a filter.",
        }
      : {
          title: "No Orders Found.",
          description:
            "What a shame get your ass to work and generate some orders.",
        }}
  >
    {#snippet stats()}
      <ListStat
        value={formatCurrency(
          rows.reduce((sum, order) => sum + order.totalValue, 0),
          "en",
        )}
        label="total in view"
      />
      <ListStat
        value={rows.filter((order) => order.status === "PENDING").length}
        label="pending"
      />
    {/snippet}
  </ListGrid>

  {#if orderDrawer}
    {#await orderDrawer then { default: OrderDrawer }}
      <OrderDrawer
        orderId={params.orderId}
        editId={params.editId}
        onClose={() => params.set({ orderId: null, editId: null })}
        onEdit={(id) => params.set({ editId: id })}
        onEditClose={() => params.set({ editId: null })}
      />
    {/await}
  {/if}

  {#if createDrawer}
    {#await createDrawer then { default: CreateOrderDrawer }}
      <CreateOrderDrawer
        open={!!params.create}
        onClose={() => params.set({ create: null })}
      />
    {/await}
  {/if}

  {#if deleteDialog && deleting !== null}
    {#await deleteDialog then { default: DeleteOrderDialog }}
      <DeleteOrderDialog id={deleting} bind:open={deleteOpen} />
    {/await}
  {/if}
</PageLayout>
