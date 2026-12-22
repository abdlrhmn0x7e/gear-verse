<script lang="ts">
  import { createQuery } from "@tanstack/svelte-query";
  import { TRPCClientError } from "@trpc/client";
  import * as Drawer from "#lib/components/ui/drawer/index.ts";
  import { Skeleton } from "#lib/components/ui/skeleton/index.ts";
  import { isMobile } from "#lib/hooks/is-mobile.svelte.ts";
  import { closeOrder, openOrderId } from "#lib/orders/order-drawer.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { trpc } from "#lib/trpc.ts";
  import { formatDate } from "#lib/utils/format-date.ts";
  import OrderDetails from "./order-details.svelte";
  import OrderStatusLabel from "./order-status-label.svelte";

  let {
    whatsappNumber,
  }: {
    /** E.164 from the store settings; questions go nowhere without one */
    whatsappNumber: string | null;
  } = $props();

  const mobile = isMobile();
  const orderId = $derived(openOrderId());
  // the drawer keeps showing the last order while it slides out after the param clears
  // svelte-ignore state_referenced_locally
  let shownId = $state(orderId);
  $effect.pre(() => {
    if (orderId) shownId = orderId;
  });

  const order = createQuery(() => ({
    queryKey: ["public", "orders", "findById", { id: shownId ?? 0 }],
    queryFn: () =>
      trpc.public.orders.queries.findById.query({ id: shownId ?? 0 }),
    enabled: !!shownId,
    // a missing order (an old or shared link) won't turn up on a retry
    retry: (failureCount: number, error: Error) =>
      !(error instanceof TRPCClientError && error.data?.code === "NOT_FOUND") &&
      failureCount < 3,
  }));
</script>

<Drawer.Root
  open={!!orderId}
  onOpenChange={(open) => {
    if (!open) void closeOrder();
  }}
  swipeDirection={mobile.current ? "down" : "right"}
>
  <Drawer.Content
    class="[--drawer-width:36rem] data-[side=bottom]:max-h-[min(92svh,calc(var(--drawer-visible-height,100svh)-1.5rem))]"
  >
    <Drawer.Header
      class="gap-1 px-3 pt-3 pb-4 text-start group-data-[side=bottom]/drawer-content:text-start"
    >
      <Drawer.Title class="text-title">
        {m.orders_orderNumber({ id: String(shownId) })}
      </Drawer.Title>
      <Drawer.Description class="flex flex-wrap items-center gap-x-3 gap-y-1">
        {#if order.data}
          <span>
            {m.orders_placed({ date: formatDate(order.data.createdAt) })}
          </span>
          <OrderStatusLabel
            status={order.data.status}
            class="text-foreground"
          />
        {:else if order.isError}
          {m.orders_drawer_loadError()}
        {:else}
          <span class="sr-only">{m.orders_drawer_loading()}</span>
        {/if}
      </Drawer.Description>
    </Drawer.Header>

    <Drawer.Body class="px-1 pb-[max(1rem,env(safe-area-inset-bottom))]">
      {#if order.data}
        <OrderDetails order={order.data} {whatsappNumber} />
      {:else if order.isPending && shownId}
        <div class="flex flex-col gap-3" aria-hidden="true">
          <Skeleton class="h-56 rounded-2xl" />
          <Skeleton class="h-40 rounded-2xl" />
          <Skeleton class="h-32 rounded-2xl" />
        </div>
      {:else if order.isError}
        <p class="px-2 text-sm text-pretty text-muted-foreground">
          {m.orders_drawer_loadErrorHint()}
        </p>
      {/if}
    </Drawer.Body>
  </Drawer.Content>
</Drawer.Root>
