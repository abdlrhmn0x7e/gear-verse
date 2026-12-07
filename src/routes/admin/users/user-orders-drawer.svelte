<script lang="ts">
  import ArrowRightIcon from "~icons/lucide/arrow-right";
  import ReceiptTextIcon from "~icons/lucide/receipt-text";
  import { createQuery } from "@tanstack/svelte-query";
  import { MediaQuery } from "svelte/reactivity";
  import { format } from "date-fns";
  import OrderStatusBadge from "#lib/components/admin/order-status-badge.svelte";
  import PaymentMethodBadge from "#lib/components/admin/payment-method-badge.svelte";
  import * as Drawer from "#lib/components/ui/drawer/index.ts";
  import * as Empty from "#lib/components/ui/empty/index.ts";
  import { Skeleton } from "#lib/components/ui/skeleton/index.ts";
  import { trpc } from "#lib/trpc.ts";
  import { formatCurrency } from "#lib/utils/format-currency.ts";

  /**
   * A user's recent orders, opened from the users list. The orders list has no customer filter, so they're listed
   * here, each opening on the orders page.
   */
  let { userId, onClose }: { userId: number | null; onClose: () => void } =
    $props();

  const mobile = new MediaQuery("max-width: 767px");
  // held while the drawer closes, so the list doesn't blank out under it
  let shown = $state<number | null>(null);
  $effect.pre(() => {
    if (userId !== null) shown = userId;
  });

  const orders = createQuery(() => ({
    queryKey: ["admin", "users", "getOrders", { userId: shown }],
    queryFn: () => trpc.admin.users.queries.getOrders.query({ userId: shown! }),
    enabled: shown !== null,
  }));
</script>

<Drawer.Root
  bind:open={() => userId !== null, (open) => !open && onClose()}
  swipeDirection={mobile.current ? "down" : "right"}
>
  <Drawer.Content>
    <Drawer.Header>
      <Drawer.Title>Orders</Drawer.Title>
      <!-- the skeleton is a div, which can't sit in the description's paragraph -->
      {#if orders.isPending}
        <Skeleton class="h-4 w-48" />
      {:else}
        <Drawer.Description class="truncate">
          {orders.data?.user.name ?? "This user"}'s most recent orders
        </Drawer.Description>
      {/if}
    </Drawer.Header>

    <div class="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-4">
      {#if orders.isPending}
        <div class="flex flex-col gap-2">
          {#each { length: 4 }, index (index)}
            <Skeleton class="h-16 w-full rounded-2xl" />
          {/each}
        </div>
      {:else if !orders.data || orders.data.orders.length === 0}
        <Empty.Root class="border">
          <Empty.Header>
            <Empty.Media variant="icon"><ReceiptTextIcon /></Empty.Media>
            <Empty.Title>No orders yet</Empty.Title>
            <Empty.Description>
              Orders this user places show up here.
            </Empty.Description>
          </Empty.Header>
        </Empty.Root>
      {:else}
        <ul class="flex flex-col gap-2">
          {#each orders.data.orders as order (order.id)}
            <li>
              <a
                href="/admin/orders?orderId={order.id}"
                class="group flex items-center gap-3 rounded-2xl border bg-input-background px-4 py-3 transition-colors hover:bg-accent/50"
              >
                <div class="flex min-w-0 flex-1 flex-col gap-1">
                  <span
                    class="flex items-center gap-2 font-medium tabular-nums"
                  >
                    #{order.id}
                    <OrderStatusBadge status={order.status} />
                  </span>
                  <span
                    class="flex items-center gap-2 text-xs whitespace-nowrap text-muted-foreground tabular-nums"
                  >
                    {format(order.createdAt, "dd MMM, yyyy")}
                    <PaymentMethodBadge method={order.paymentMethod} />
                  </span>
                </div>
                <span class="text-sm tabular-nums">
                  {formatCurrency(Number(order.totalPrice ?? 0), "en")}
                </span>
                <ArrowRightIcon
                  class="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                />
              </a>
            </li>
          {/each}
        </ul>
      {/if}
    </div>
  </Drawer.Content>
</Drawer.Root>
