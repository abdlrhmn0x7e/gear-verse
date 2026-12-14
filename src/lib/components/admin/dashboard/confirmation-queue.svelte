<script lang="ts">
  import { invalidateAll } from "$app/navigation";
  import { createMutation, useQueryClient } from "@tanstack/svelte-query";
  import CircleCheckIcon from "~icons/lucide/circle-check";
  import CircleXIcon from "~icons/lucide/circle-x";
  import ClockIcon from "~icons/lucide/clock";
  import PhoneIcon from "~icons/lucide/phone";
  import {
    formatAge,
    formatGovernorate,
    formatMoney,
    isOverdue,
    telLink,
  } from "#lib/admin/dashboard/format.ts";
  import { refreshOrderViews } from "#lib/admin/list-queries.ts";
  import ConfirmDialog from "#lib/components/admin/confirm-dialog.svelte";
  import NextStatusButton from "#lib/components/admin/orders/next-status-button.svelte";
  import WhatsappActions from "#lib/components/admin/whatsapp-actions.svelte";
  import { Badge } from "#lib/components/ui/badge/index.ts";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import { trpc, type RouterOutput } from "#lib/trpc.ts";
  import { cn } from "#lib/utils/cn.ts";
  import Panel from "./panel.svelte";
  import PanelEmpty from "./panel-empty.svelte";

  type Pending = RouterOutput["admin"]["dashboard"]["queries"]["pending"];
  type PendingOrder = Pending["orders"][number];

  /** Pending then contacted orders, oldest first. */
  let {
    pending,
    now,
    class: className,
  }: { pending: Pending; now: Date; class?: string } = $props();

  const queryClient = useQueryClient();
  let selected = $state<PendingOrder | null>(null);
  let cancelOpen = $state(false);
  const cancel = createMutation(() => ({
    mutationFn: (id: number) =>
      trpc.admin.orders.mutations.update.mutate({ id, status: "CANCELLED" }),
    onSuccess: async (_, id) => {
      toast.success(`Order #${id} cancelled`);
      await Promise.all([refreshOrderViews(queryClient), invalidateAll()]);
      cancelOpen = false;
    },
    onError: (error) => toast.error(error.message),
  }));

  function itemSummary(order: PendingOrder) {
    const [only] = order.lines;
    if (order.lines.length === 1 && only) {
      return { title: only.title, suffix: `×${only.quantity}` };
    }
    return { title: `${order.quantity} items`, suffix: null };
  }

  const area = (order: PendingOrder) =>
    [order.city, order.governorate && formatGovernorate(order.governorate)]
      .filter(Boolean)
      .join(", ");
</script>

<Panel
  title="Needs confirmation"
  description="Before dispatch, verify payment of the shipping fee for cash on delivery or the full amount for prepaid orders."
  link={{ href: "/admin/orders?status=PENDING", label: "View all orders" }}
  class={className}
>
  {#snippet titleContent()}
    {#if pending.count > 0}
      <Badge variant="secondary" class="rounded-full bg-accent tabular-nums">
        {pending.count}
      </Badge>
    {/if}
  {/snippet}

  {#if pending.orders.length === 0}
    <PanelEmpty icon={CircleCheckIcon}>
      You're all caught up. New orders will wait here for their confirmation
      call.
    </PanelEmpty>
  {:else}
    <ul class="flex flex-col divide-y divide-border">
      {#each pending.orders as order (order.id)}
        {@const overdue = isOverdue(order.createdAt, now)}
        {@const items = itemSummary(order)}
        {@const where = area(order)}
        <li class="@container/row py-3">
          <div
            class="flex flex-col gap-2.5 @3xl/row:flex-row @3xl/row:items-center @3xl/row:gap-4"
          >
            <div class="flex min-w-0 flex-1 items-start gap-3">
              <div class="min-w-0 flex-1">
                <p class="flex min-w-0 items-baseline gap-2">
                  <span class="truncate font-medium">{order.customerName}</span>
                  <a
                    href="/admin/orders?orderId={order.id}"
                    class="shrink-0 text-xs text-muted-foreground tabular-nums underline-offset-4 hover:text-foreground hover:underline"
                  >
                    #{order.id}
                  </a>
                  {#if order.paymentMethod === "ONLINE"}
                    <Badge variant="secondary">Prepay</Badge>
                  {/if}
                </p>
                <p class="flex min-w-0 gap-1 text-xs text-muted-foreground">
                  {#if where}<span class="shrink-0">{where} ·</span>{/if}
                  <span class="truncate" title={items.title}>
                    {items.title}
                  </span>
                  {#if items.suffix}
                    <span class="shrink-0 tabular-nums">{items.suffix}</span>
                  {/if}
                </p>
              </div>

              <div class="shrink-0 text-right">
                <p class="text-sm font-medium tabular-nums">
                  {formatMoney(order.total)}
                </p>
                <p
                  class={cn(
                    "flex items-center justify-end gap-1 text-xs tabular-nums",
                    overdue
                      ? "font-medium text-warning-foreground"
                      : "text-muted-foreground",
                  )}
                >
                  <ClockIcon aria-hidden="true" class="size-3" />
                  <span class="sr-only">Waiting </span>
                  {formatAge(order.createdAt, now)}
                </p>
              </div>
            </div>

            <div class="flex shrink-0 flex-wrap items-center gap-1.5">
              {#if order.phoneNumber}
                <Button
                  variant="outline"
                  size="sm"
                  href={telLink(order.phoneNumber)}
                >
                  <PhoneIcon data-icon="inline-start" />
                  Call
                </Button>
              {/if}
              <WhatsappActions confirmation={order} size="icon-sm" />
              <NextStatusButton {order} onUpdated={invalidateAll} />
              <Button
                id="cancel-order-{order.id}"
                variant="destructive-ghost"
                size="sm"
                class="text-destructive"
                aria-label="Cancel order #{order.id}"
                disabled={cancel.isPending}
                onclick={() => {
                  selected = order;
                  cancelOpen = true;
                }}
              >
                <CircleXIcon data-icon="inline-start" />
                Cancel order
              </Button>
            </div>
          </div>
        </li>
      {/each}
    </ul>
  {/if}
</Panel>

{#if selected}
  {@const order = selected}
  <ConfirmDialog
    bind:open={cancelOpen}
    title="Cancel order #{order.id}?"
    description="This will cancel the order for {order.customerName} and return reserved items to stock."
    cancelLabel="Keep order"
    confirmLabel="Cancel order"
    confirmIcon={CircleXIcon}
    pending={cancel.isPending}
    onConfirm={() => cancel.mutate(order.id)}
  />
{/if}
