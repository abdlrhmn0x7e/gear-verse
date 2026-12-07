<script lang="ts">
  import PlusIcon from "~icons/lucide/plus";
  import { createMutation, useQueryClient } from "@tanstack/svelte-query";
  import Spinner from "#lib/components/admin/spinner.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as Dialog from "#lib/components/ui/dialog/index.ts";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import type { CreateUserInput } from "#lib/schemas/entities/users.ts";
  import { trpc } from "#lib/trpc.ts";
  import CustomerForm from "./customer-form.svelte";

  /** Adds a customer by name, for an order taken over the phone. */
  let { open = $bindable(false) }: { open?: boolean } = $props();

  const queryClient = useQueryClient();
  const formId = $props.id();

  const create = createMutation(() => ({
    mutationFn: (input: CreateUserInput) =>
      trpc.admin.users.mutations.create.mutate(input),
    onSuccess: () => {
      toast.success("User created successfully");
      void queryClient.invalidateQueries({
        queryKey: ["admin", "users", "getPage"],
      });
      open = false;
    },
    onError: (error) => toast.error(error.message || "Failed to create user"),
  }));
</script>

<Dialog.Root bind:open>
  <Dialog.Content>
    <Dialog.Header>
      <Dialog.Title>Add Customer</Dialog.Title>
      <Dialog.Description>Add a new customer to the system.</Dialog.Description>
    </Dialog.Header>
    <Dialog.Body>
      <!-- a fresh form, and a fresh placeholder email, each time it opens -->
      {#if open}
        <CustomerForm {formId} onSubmit={(values) => create.mutate(values)} />
      {/if}
    </Dialog.Body>
    <Dialog.Footer>
      <Button type="submit" form={formId} disabled={create.isPending}>
        {#if create.isPending}
          <Spinner data-icon="inline-start" />
        {:else}
          <PlusIcon data-icon="inline-start" />
        {/if}
        Add Customer
      </Button>
    </Dialog.Footer>
  </Dialog.Content>
</Dialog.Root>
