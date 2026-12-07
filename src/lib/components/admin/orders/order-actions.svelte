<script lang="ts">
  import ClockFadingIcon from "~icons/lucide/clock-fading";
  import HashIcon from "~icons/lucide/hash";
  import MapPinIcon from "~icons/lucide/map-pin";
  import MoreHorizontalIcon from "~icons/lucide/more-horizontal";
  import PencilIcon from "~icons/lucide/pencil";
  import PhoneIcon from "~icons/lucide/phone";
  import Trash2Icon from "~icons/lucide/trash-2";
  import { createMutation, useQueryClient } from "@tanstack/svelte-query";
  import { Clipboard } from "#lib/admin/clipboard.svelte.ts";
  import { refreshOrderViews } from "#lib/admin/list-queries.ts";
  import OrderStatusBadge from "#lib/components/admin/order-status-badge.svelte";
  import {
    orderStatuses,
    type OrderStatusValue,
  } from "#lib/components/admin/order-status.ts";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as DropdownMenu from "#lib/components/ui/dropdown-menu/index.ts";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import { trpc } from "#lib/trpc.ts";

  /** A row's menu: edit, any status, delete, and copying what a courier asks for. The page owns the edit drawer and the delete dialog. */
  let {
    id,
    phoneNumber,
    addressLine,
    editHref,
    onDelete,
  }: {
    id: number;
    phoneNumber: string | null;
    addressLine: string;
    /** Opens the order's edit drawer over its details. */
    editHref: string;
    onDelete: () => void;
  } = $props();

  const queryClient = useQueryClient();
  const clipboard = new Clipboard();

  const update = createMutation(() => ({
    mutationFn: (input: { id: number; status: OrderStatusValue }) =>
      trpc.admin.orders.mutations.update.mutate(input),
    onSuccess: () => void refreshOrderViews(queryClient),
    onError: (error) =>
      toast.error(
        error.message || `Couldn't change order #${id}'s status. Try again.`,
      ),
  }));
</script>

<DropdownMenu.Root>
  <DropdownMenu.Trigger>
    {#snippet child({ props })}
      <Button {...props} variant="ghost" size="icon-sm" aria-label="Open menu">
        <MoreHorizontalIcon />
      </Button>
    {/snippet}
  </DropdownMenu.Trigger>
  <DropdownMenu.Content align="end">
    <DropdownMenu.Group class="w-3xs space-y-1">
      <DropdownMenu.Label>Order Actions</DropdownMenu.Label>

      <DropdownMenu.Item>
        {#snippet child({ props })}
          <a href={editHref} {...props}>
            <PencilIcon class="text-muted-foreground" />
            Edit
          </a>
        {/snippet}
      </DropdownMenu.Item>

      <DropdownMenu.Sub>
        <DropdownMenu.SubTrigger>
          <ClockFadingIcon />
          Change Status
        </DropdownMenu.SubTrigger>
        <DropdownMenu.SubContent class="w-3xs">
          {#each orderStatuses as status (status)}
            <DropdownMenu.Item
              disabled={update.isPending}
              onSelect={() => update.mutate({ id, status })}
            >
              <OrderStatusBadge variant="plain" {status} />
            </DropdownMenu.Item>
          {/each}
        </DropdownMenu.SubContent>
      </DropdownMenu.Sub>

      <DropdownMenu.Item variant="destructive" onSelect={onDelete}>
        <Trash2Icon />
        Delete order
      </DropdownMenu.Item>
    </DropdownMenu.Group>

    <DropdownMenu.Separator />

    <DropdownMenu.Group>
      <DropdownMenu.Label>Copy</DropdownMenu.Label>
      <DropdownMenu.Item
        onSelect={() =>
          void clipboard.copy(String(id), {
            success: "Order number copied",
            error: "Couldn't copy the order number. Try again.",
          })}
      >
        <HashIcon class="text-muted-foreground" />
        Copy order number
      </DropdownMenu.Item>
      {#if phoneNumber}
        <DropdownMenu.Item
          onSelect={() =>
            void clipboard.copy(phoneNumber, {
              success: "Phone number copied",
              error: "Couldn't copy the phone number. Try again.",
            })}
        >
          <PhoneIcon class="text-muted-foreground" />
          Copy phone number
        </DropdownMenu.Item>
      {/if}
      {#if addressLine}
        <DropdownMenu.Item
          onSelect={() =>
            void clipboard.copy(addressLine, {
              success: "Address copied",
              error: "Couldn't copy the address. Try again.",
            })}
        >
          <MapPinIcon class="text-muted-foreground" />
          Copy address
        </DropdownMenu.Item>
      {/if}
    </DropdownMenu.Group>
  </DropdownMenu.Content>
</DropdownMenu.Root>
