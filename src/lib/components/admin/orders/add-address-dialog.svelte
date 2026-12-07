<script lang="ts">
  import PlusIcon from "~icons/lucide/plus";
  import { createMutation, useQueryClient } from "@tanstack/svelte-query";
  import Spinner from "#lib/components/admin/spinner.svelte";
  import AddressForm from "#lib/components/forms/address-form.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as Dialog from "#lib/components/ui/dialog/index.ts";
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

<Dialog.Root bind:open>
  <Dialog.Content
    class="max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto]"
  >
    <Dialog.Header>
      <Dialog.Title>Add Address</Dialog.Title>
    </Dialog.Header>
    <Dialog.Body class="-mx-6 -my-1 min-h-0 overflow-y-auto px-6 py-1">
      {#if open}
        <AddressForm
          id={formId}
          onSubmit={(values) => create.mutate({ userId, ...values })}
        />
      {/if}
    </Dialog.Body>
    <Dialog.Footer>
      <Button type="submit" form={formId} disabled={create.isPending}>
        {#if create.isPending}
          <Spinner data-icon="inline-start" />
        {:else}
          <PlusIcon data-icon="inline-start" />
        {/if}
        Add Address
      </Button>
    </Dialog.Footer>
  </Dialog.Content>
</Dialog.Root>
