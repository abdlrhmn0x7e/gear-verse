<script lang="ts">
  import { createMutation, useQueryClient } from "@tanstack/svelte-query";
  import { refreshOrderViews } from "#lib/admin/list-queries.ts";
  import {
    nextOrderStatus,
    orderStatusMap,
    type OrderStatusValue,
  } from "#lib/components/admin/order-status.ts";
  import * as AlertDialog from "#lib/components/ui/alert-dialog/index.ts";
  import { Button, buttonVariants } from "#lib/components/ui/button/index.ts";
  import * as Field from "#lib/components/ui/field/index.ts";
  import { Input } from "#lib/components/ui/input/index.ts";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import type { OrderPaymentMethod } from "#lib/orders/status.ts";
  import { trpc, type RouterInput } from "#lib/trpc.ts";

  /**
   * Moves an order one step along Pending → Contacted → Confirmed → Shipped → Delivered. Shipping asks for the Aramex
   * tracking number first; the other steps take one click. Renders nothing for a final status.
   */
  let {
    order,
    onUpdated,
  }: {
    order: {
      id: number;
      status: OrderStatusValue;
      paymentMethod: OrderPaymentMethod;
      trackingNumber?: string | null;
    };
    /** after the status is saved, for a page that renders the order from load data and must reload it */
    onUpdated?: () => void;
  } = $props();

  const queryClient = useQueryClient();
  const next = $derived(nextOrderStatus[order.status]);

  const update = createMutation(() => ({
    mutationFn: (
      input: RouterInput["admin"]["orders"]["mutations"]["update"],
    ) => trpc.admin.orders.mutations.update.mutate(input),
    onSuccess: (_, input) => {
      toast.success(
        `Order #${order.id} is now ${orderStatusMap[input.status!].label.toLowerCase()}`,
      );
      void refreshOrderViews(queryClient);
      onUpdated?.();
    },
    onError: (error) =>
      toast.error(
        error.message || `Couldn't update order #${order.id}. Try again.`,
      ),
  }));

  let shipping = $state(false);
  let trackingNumber = $state("");
  const inputId = $derived(`ship-tracking-${order.id}`);
</script>

{#snippet label(status: OrderStatusValue, action: string)}
  {@const Icon = orderStatusMap[status].icon}
  <Icon />
  {action}
{/snippet}

{#if next?.status === "SHIPPED"}
  <AlertDialog.Root
    bind:open={
      () => shipping,
      (open) => {
        // each opening starts from the order's saved number
        if (open) trackingNumber = order.trackingNumber ?? "";
        shipping = open;
      }
    }
  >
    <AlertDialog.Trigger
      class={buttonVariants({ variant: "outline", size: "sm" })}
      disabled={update.isPending}
      onclick={(event: MouseEvent) => event.stopPropagation()}
    >
      {@render label(next.status, next.action)}
    </AlertDialog.Trigger>
    <AlertDialog.Content
      onclick={(event: MouseEvent) => event.stopPropagation()}
    >
      <AlertDialog.Header>
        <AlertDialog.Title>Ship order #{order.id}?</AlertDialog.Title>
        <AlertDialog.Description>
          {#if order.paymentMethod === "ONLINE"}
            Verify that the full amount, including shipping, has been paid
            before dispatch.
          {:else}
            Verify that the shipping fee has been paid. The courier collects
            only the remaining balance in cash.
          {/if}
        </AlertDialog.Description>
      </AlertDialog.Header>
      <Field.Field>
        <Field.Label for={inputId}>Aramex tracking number</Field.Label>
        <Input
          id={inputId}
          bind:value={trackingNumber}
          inputmode="numeric"
          autocomplete="off"
          maxlength={64}
        />
        <Field.Description>
          Optional. The customer gets a Track your package button with it.
        </Field.Description>
      </Field.Field>
      <AlertDialog.Footer>
        <AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
        <AlertDialog.Action
          onclick={() => {
            shipping = false;
            update.mutate({
              id: order.id,
              status: "SHIPPED",
              trackingNumber: trackingNumber.trim() || null,
            });
          }}
        >
          {@render label(next.status, next.action)}
        </AlertDialog.Action>
      </AlertDialog.Footer>
    </AlertDialog.Content>
  </AlertDialog.Root>
{:else if next}
  <Button
    variant="outline"
    size="sm"
    disabled={update.isPending}
    onclick={(event: MouseEvent) => {
      // rows open the order drawer on click
      event.stopPropagation();
      update.mutate({ id: order.id, status: next.status });
    }}
  >
    {@render label(next.status, next.action)}
  </Button>
{/if}
