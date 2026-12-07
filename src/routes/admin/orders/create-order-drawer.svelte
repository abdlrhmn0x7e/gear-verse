<script lang="ts">
  import PlusIcon from "~icons/lucide/plus";
  import { createMutation, useQueryClient } from "@tanstack/svelte-query";
  import { MediaQuery } from "svelte/reactivity";
  import { refreshOrderViews } from "#lib/admin/list-queries.ts";
  import type { OrderFormValues } from "#lib/admin/orders/order-form.ts";
  import OrderForm from "#lib/components/admin/orders/order-form.svelte";
  import Spinner from "#lib/components/admin/spinner.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as Drawer from "#lib/components/ui/drawer/index.ts";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import { trpc } from "#lib/trpc.ts";

  /** A new order written on a customer's behalf. Open while the URL has `create=true`. */
  let { open, onClose }: { open: boolean; onClose: () => void } = $props();

  const mobile = new MediaQuery("max-width: 767px");
  const queryClient = useQueryClient();
  const formId = $props.id();

  const create = createMutation(() => ({
    mutationFn: (input: OrderFormValues) =>
      trpc.admin.orders.mutations.create.mutate(input),
    onSuccess: () => {
      void refreshOrderViews(queryClient);
      toast.success("Order created successfully");
      onClose();
    },
    onError: (error) =>
      toast.error(
        error.message ||
          "Couldn't create the order. Check each item has enough stock.",
      ),
  }));
</script>

<Drawer.Root
  bind:open={() => open, (next) => !next && onClose()}
  swipeDirection={mobile.current ? "down" : "right"}
>
  <Drawer.Content class="data-[side=right]:sm:max-w-2xl">
    <Drawer.Header>
      <Drawer.Title class="text-lg">New order</Drawer.Title>
    </Drawer.Header>
    <Drawer.Body class="pt-2">
      <!-- a fresh form each time it opens, as legacy's drawer mounted its content on open -->
      {#if open}
        <OrderForm {formId} onSubmit={(values) => create.mutate(values)} />
      {/if}
    </Drawer.Body>
    <Drawer.Footer>
      <Button type="submit" form={formId} disabled={create.isPending}>
        {#if create.isPending}
          <Spinner data-icon="inline-start" />
        {:else}
          <PlusIcon data-icon="inline-start" />
        {/if}
        Create order
      </Button>
    </Drawer.Footer>
  </Drawer.Content>
</Drawer.Root>
