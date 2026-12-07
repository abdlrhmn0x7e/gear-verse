<script lang="ts">
  import { invalidateAll } from "$app/navigation";
  import {
    nextOrderStatus,
    orderStatusMap,
    type OrderStatusValue,
  } from "#lib/components/admin/order-status.ts";
  import { Button } from "#lib/components/ui/button/index.ts";

  /**
   * Moves a queued order one step: Pending to Contacted, Contacted to Confirmed. The queue holds only those two
   * statuses, so the ship step and its tracking number dialog are left to the orders section.
   * shortcut: the dashboard's own copy of the orders section's next-status button; swap it for that one at merge.
   */
  let { order }: { order: { id: number; status: OrderStatusValue } } = $props();

  const next = $derived(nextOrderStatus[order.status]);
  let pending = $state(false);

  async function advance(status: OrderStatusValue) {
    pending = true;
    const [{ trpc }, { toast }] = await Promise.all([
      import("#lib/trpc.ts"),
      import("#lib/components/ui/toast/index.ts"),
    ]);
    try {
      await trpc.admin.orders.mutations.update.mutate({ id: order.id, status });
      toast.success(
        `Order #${order.id} is now ${orderStatusMap[status].label.toLowerCase()}`,
      );
      await invalidateAll();
    } catch (error) {
      toast.error(
        (error instanceof Error && error.message) ||
          `Couldn't update order #${order.id}. Try again.`,
      );
    } finally {
      pending = false;
    }
  }
</script>

{#if next && next.status !== "SHIPPED"}
  {@const Icon = orderStatusMap[next.status].icon}
  <Button
    variant="outline"
    size="sm"
    disabled={pending}
    onclick={() => advance(next.status)}
  >
    <Icon />
    {next.action}
  </Button>
{/if}
