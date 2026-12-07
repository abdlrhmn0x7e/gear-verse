<script lang="ts">
  import { createMutation, useQueryClient } from "@tanstack/svelte-query";
  import { untrack } from "svelte";
  import { defaults, superForm } from "sveltekit-superforms";
  import { zod4 } from "sveltekit-superforms/adapters";
  import { refreshOrderViews } from "#lib/admin/list-queries.ts";
  import * as Form from "#lib/components/ui/form/index.ts";
  import { Input } from "#lib/components/ui/input/index.ts";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import {
    renameUserInputSchema,
    type RenameUserInput,
  } from "#lib/schemas/contracts/admin/users.ts";
  import { trpc } from "#lib/trpc.ts";

  let {
    formId,
    userId,
    defaultName,
    pending = $bindable(false),
    onDone,
  }: {
    formId: string;
    userId: number;
    defaultName: string;
    pending?: boolean;
    onDone: () => void;
  } = $props();

  const queryClient = useQueryClient();

  const rename = createMutation(() => ({
    mutationFn: (input: RenameUserInput) =>
      trpc.admin.users.mutations.rename.mutate(input),
    onSuccess: () => {
      toast.success("Customer named");
      void refreshOrderViews(queryClient);
      onDone();
    },
    onError: (error) =>
      toast.error(error.message || "Couldn't save the name. Try again."),
  }));
  $effect(() => {
    pending = rename.isPending;
  });

  const schema = zod4(renameUserInputSchema.pick({ name: true }));
  const { initial, id } = untrack(() => ({
    initial: { name: defaultName },
    id: formId,
  }));
  const form = superForm(defaults(initial, schema), {
    SPA: true,
    id,
    validators: schema,
    resetForm: false,
    onUpdate: ({ form }) => {
      if (form.valid) rename.mutate({ userId, name: form.data.name });
    },
  });
  const { form: values, enhance } = form;
</script>

<form id={formId} method="POST" use:enhance>
  <Form.Field {form} name="name">
    <Form.Control>
      {#snippet children({ props })}
        <Form.Label>Name</Form.Label>
        <Input {...props} bind:value={$values.name} autocomplete="off" />
      {/snippet}
    </Form.Control>
    <Form.FieldErrors />
  </Form.Field>
</form>
