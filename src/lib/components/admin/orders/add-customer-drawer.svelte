<script lang="ts">
  import PlusIcon from "~icons/lucide/plus";
  import { createMutation, useQueryClient } from "@tanstack/svelte-query";
  import FormDrawer from "#lib/components/admin/form-drawer.svelte";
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

<!-- the sheet mounts its content each time it opens, so each opening starts a fresh form and placeholder email -->
<FormDrawer
  bind:open
  title="Add Customer"
  description="Add a new customer to the system."
  {formId}
  submitLabel="Add Customer"
  submitIcon={PlusIcon}
  submitting={create.isPending}
>
  <CustomerForm {formId} onSubmit={(values) => create.mutate(values)} />
</FormDrawer>
