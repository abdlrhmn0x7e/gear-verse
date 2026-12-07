<script lang="ts">
  import SaveIcon from "~icons/lucide/save";
  import XIcon from "~icons/lucide/x";
  import {
    createMutation,
    createQuery,
    useQueryClient,
  } from "@tanstack/svelte-query";
  import { MediaQuery } from "svelte/reactivity";
  import { refreshOrderViews } from "#lib/admin/list-queries.ts";
  import {
    editOrderPayload,
    type OrderFormValues,
  } from "#lib/admin/orders/order-form.ts";
  import { orderDetailsKey } from "#lib/admin/orders/orders.ts";
  import Spinner from "#lib/components/admin/spinner.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as Drawer from "#lib/components/ui/drawer/index.ts";
  import * as Field from "#lib/components/ui/field/index.ts";
  import { Skeleton } from "#lib/components/ui/skeleton/index.ts";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import { trpc, type RouterInput } from "#lib/trpc.ts";
  import OrderForm, {
    QUANTITY_COLUMN,
    REMOVE_COLUMN,
  } from "./order-form.svelte";

  /** Opens over the order's details drawer, which it is rendered inside; closing or saving drops back to the details. */
  let { editId, onClose }: { editId: number | null; onClose: () => void } =
    $props();

  const mobile = new MediaQuery("max-width: 767px");
  const queryClient = useQueryClient();
  const formId = $props.id();
  // held while the drawer closes, so the form doesn't blank out under it
  let shown = $state<number | null>(null);
  $effect.pre(() => {
    if (editId !== null) shown = editId;
  });

  const order = createQuery(() => ({
    queryKey: ["admin", "orders", "findById", { id: shown ?? 0 }],
    queryFn: () => trpc.admin.orders.queries.findById.query({ id: shown ?? 0 }),
    enabled: !!shown,
  }));
  // the details drawer underneath has already loaded this; it names the customer and items the pickers can't find on
  // their first page
  const details = createQuery(() => ({
    queryKey: orderDetailsKey(shown ?? 0),
    queryFn: () =>
      trpc.admin.orders.queries.findDetailsById.query({ id: shown ?? 0 }),
    enabled: !!shown,
  }));
  const selected = $derived(
    order.data && details.data
      ? {
          customer: details.data.user?.name
            ? {
                id: order.data.userId,
                name: details.data.user.name,
                image: details.data.user.image,
              }
            : null,
          items: details.data.items.map((item) => ({
            productId: item.productId,
            productVariantId: item.productVariantId ?? null,
            title: item.title,
            thumbnailUrl: item.thumbnailUrl,
            values: item.values ?? [],
          })),
        }
      : undefined,
  );

  const update = createMutation(() => ({
    mutationFn: (
      input: RouterInput["admin"]["orders"]["mutations"]["update"],
    ) => trpc.admin.orders.mutations.update.mutate(input),
    onSuccess: () => {
      void refreshOrderViews(queryClient);
      toast.success("Order updated");
      onClose();
    },
    onError: (error) =>
      toast.error(
        error.message ||
          "Couldn't save the order. Check each item has enough stock.",
      ),
  }));

  function onEdit(values: Partial<OrderFormValues>) {
    if (!editId) return;
    update.mutate(editOrderPayload(editId, values));
  }
</script>

<Drawer.Root
  bind:open={() => editId !== null, (open) => !open && onClose()}
  swipeDirection={mobile.current ? "down" : "right"}
>
  <Drawer.Content class="data-[side=right]:sm:max-w-xl">
    <Drawer.Header>
      <Drawer.Title class="text-lg">
        Edit order <span class="tabular-nums">#{shown}</span>
      </Drawer.Title>
    </Drawer.Header>

    <Drawer.Body class="pt-2">
      {#if order.isPending}
        <div class="flex flex-col gap-8" aria-hidden="true">
          <Field.Set class="gap-5">
            <Field.Legend>Customer</Field.Legend>
            {#each { length: 2 }, index (index)}
              <div class="flex flex-col gap-2">
                <Skeleton class="h-4 w-28" />
                <Skeleton class="h-10 w-full rounded-xl" />
              </div>
            {/each}
          </Field.Set>
          <Field.Set class="gap-2">
            <div class="-mt-1 mb-1 flex items-center justify-between gap-4">
              <p class="text-base font-medium">Items</p>
              <Skeleton class="h-8 w-26 rounded-full" />
            </div>
            <Skeleton class="h-3 w-full max-w-40" />
            {#each { length: 2 }, index (index)}
              <div class="flex gap-2">
                <Skeleton class="h-10 flex-1 rounded-xl" />
                <Skeleton class="h-10 rounded-xl {QUANTITY_COLUMN}" />
                <Skeleton class="rounded-full {REMOVE_COLUMN}" />
              </div>
            {/each}
          </Field.Set>
          <Field.Set class="gap-2">
            <Field.Legend>Payment</Field.Legend>
            <div class="grid gap-2 sm:grid-cols-2">
              <Skeleton class="h-[74px] rounded-2xl" />
              <Skeleton class="h-[74px] rounded-2xl" />
            </div>
          </Field.Set>
        </div>
      {:else if order.data}
        <!-- a fresh form per order, so one order's edits never show on the next -->
        {#key shown}
          <OrderForm {formId} initial={order.data} {selected} {onEdit} />
        {/key}
      {/if}
    </Drawer.Body>
    <Drawer.Footer class="flex-col-reverse sm:flex-row sm:justify-end">
      <Button variant="outline" onclick={onClose}>
        <XIcon data-icon="inline-start" />
        Cancel
      </Button>
      <Button
        type="submit"
        form={formId}
        disabled={update.isPending || order.isPending}
      >
        {#if update.isPending}
          <Spinner data-icon="inline-start" />
        {:else}
          <SaveIcon data-icon="inline-start" />
        {/if}
        Save order
      </Button>
    </Drawer.Footer>
  </Drawer.Content>
</Drawer.Root>
