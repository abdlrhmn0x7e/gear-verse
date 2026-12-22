<script lang="ts">
  import { createMutation, useQueryClient } from "@tanstack/svelte-query";
  import { isTRPCClientError } from "@trpc/client";
  import type { AppRouter } from "#server/api/_app.ts";
  import AddressDialog from "#lib/components/checkout/add-address-dialog.svelte";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import type { Order } from "#lib/orders/status.ts";
  import { m } from "#lib/paraglide/messages.js";
  import type { CreateAddressInput } from "#lib/schemas/entities/address.ts";
  import { trpc } from "#lib/trpc.ts";

  let {
    open = $bindable(),
    address,
    orderId,
    shippingFee,
    onRefresh,
  }: {
    open: boolean;
    address: NonNullable<Order["address"]>;
    orderId: number;
    shippingFee: number | null;
    onRefresh?: () => Promise<void>;
  } = $props();

  const queryClient = useQueryClient();
  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["public", "orders"] }),
      onRefresh?.(),
    ]);
    open = false;
  }

  const edit = createMutation(() => ({
    mutationFn: (values: CreateAddressInput) =>
      trpc.public.orders.mutations.editAddress.mutate({
        id: orderId,
        expectedAddressId: address.id,
        address: values,
      }),
    onSuccess: () => {
      toast.success(m.orders_details_addressSaved());
      return refresh();
    },
    onError: (error) => {
      const code = isTRPCClientError<AppRouter>(error)
        ? error.data?.code
        : undefined;
      if (code === "CONFLICT" || code === "NOT_FOUND") {
        toast.error(m.orders_details_addressChanged());
        return refresh();
      }
      toast.error(m.orders_details_addressError());
    },
  }));
</script>

<AddressDialog
  bind:open
  initial={address}
  destination={{ governorate: address.governorate, shippingFee }}
  description={m.orders_details_editAddressHint()}
  pending={edit.isPending}
  onSubmit={(values: CreateAddressInput) => {
    if (!edit.isPending) edit.mutate(values);
  }}
/>
