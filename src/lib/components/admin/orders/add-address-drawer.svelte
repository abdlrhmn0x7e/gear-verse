<script lang="ts">
  import PlusIcon from "~icons/lucide/plus";
  import { createMutation, useQueryClient } from "@tanstack/svelte-query";
  import FormDrawer from "#lib/components/admin/form-drawer.svelte";
  import AddressForm from "#lib/components/forms/address-form.svelte";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import type { CreateAddressInput } from "#lib/schemas/entities/address.ts";
  import { trpc } from "#lib/trpc.ts";

  /** Adds an address to a customer's book, for the order being written. */
  let { userId, open = $bindable(false) }: { userId: number; open?: boolean } =
    $props();

  const queryClient = useQueryClient();
  const formId = $props.id();

  const create = createMutation(() => ({
    mutationFn: (input: CreateAddressInput & { userId: number }) =>
      trpc.admin.addresses.mutations.create.mutate(input),
    onSuccess: () => {
      toast.success("Address created successfully");
      void queryClient.invalidateQueries({
        queryKey: ["admin", "addresses", "findByUserId", { userId }],
      });
      open = false;
    },
    onError: (error) =>
      toast.error(error.message || "Failed to create address"),
  }));
</script>

<FormDrawer
  bind:open
  title="Add Address"
  {formId}
  submitLabel="Add Address"
  submitIcon={PlusIcon}
  submitting={create.isPending}
>
  <AddressForm
    id={formId}
    onSubmit={(values) => create.mutate({ userId, ...values })}
  />
</FormDrawer>
