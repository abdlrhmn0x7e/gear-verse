<script lang="ts">
  import { createMutation, useQueryClient } from "@tanstack/svelte-query";
  import { refreshOrderViews } from "#lib/admin/list-queries.ts";
  import OrderStatusBadge from "#lib/components/admin/order-status-badge.svelte";
  import * as Select from "#lib/components/ui/select/index.ts";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import {
    orderItemStatusEnum,
    type OrderStatus,
    type SetOrderItemStatusInput,
  } from "#lib/schemas/entities/order.ts";
  import { trpc } from "#lib/trpc.ts";

  /** One line's own status, e.g. the in-stock lines shipped while a backordered one is sourced. */
  let {
    itemId,
    status,
    orderStatus,
  }: {
    itemId: number;
    status: OrderStatus | null;
    orderStatus: OrderStatus;
  } = $props();

  const FOLLOW_ORDER = "ORDER";
  const queryClient = useQueryClient();

  const setStatus = createMutation(() => ({
    mutationFn: (input: SetOrderItemStatusInput) =>
      trpc.admin.orders.mutations.setItemStatus.mutate(input),
    onSuccess: () => void refreshOrderViews(queryClient),
    onError: (error) =>
      toast.error(
        error.message || "Couldn't change the item's status. Try again.",
      ),
  }));
</script>

<Select.Root
  type="single"
  value={status ?? FOLLOW_ORDER}
  onValueChange={(value) =>
    setStatus.mutate({
      id: itemId,
      status: value === FOLLOW_ORDER ? null : orderItemStatusEnum.parse(value),
    })}
  disabled={setStatus.isPending}
>
  <Select.Trigger size="sm" aria-label="Item status">
    <OrderStatusBadge variant="plain" status={status ?? orderStatus} />
    {#if !status}<span class="text-muted-foreground">(order)</span>{/if}
  </Select.Trigger>
  <Select.Content>
    <Select.Item value={FOLLOW_ORDER} label="Same as the order">
      Same as the order
    </Select.Item>
    <Select.Separator />
    {#each orderItemStatusEnum.options as option (option)}
      <Select.Item value={option} label={option}>
        <OrderStatusBadge variant="plain" status={option} />
      </Select.Item>
    {/each}
  </Select.Content>
</Select.Root>
