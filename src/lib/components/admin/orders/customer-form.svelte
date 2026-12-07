<script lang="ts">
  import { untrack } from "svelte";
  import { defaults, superForm } from "sveltekit-superforms";
  import { zod4 } from "sveltekit-superforms/adapters";
  import * as Form from "#lib/components/ui/form/index.ts";
  import { Input } from "#lib/components/ui/input/index.ts";
  import {
    createUserInputSchema,
    type CreateUserInput,
  } from "#lib/schemas/entities/users.ts";

  let {
    formId,
    onSubmit,
  }: { formId: string; onSubmit: (values: CreateUserInput) => void } = $props();

  const schema = zod4(createUserInputSchema);
  // a customer added by hand has no email yet; a placeholder keeps the account unique
  const { initial, id } = untrack(() => ({
    initial: {
      name: "",
      email: `temp-user-${Date.now()}@gearverse.com`,
      role: "user" as const,
      isAnonymous: false,
    },
    id: formId,
  }));
  const form = superForm(defaults(initial, schema), {
    SPA: true,
    id,
    validators: schema,
    resetForm: false,
    onUpdate: ({ form }) => {
      if (form.valid) onSubmit(form.data);
    },
  });
  const { form: values, enhance } = form;
</script>

<form id={formId} method="POST" use:enhance>
  <Form.Field {form} name="name">
    <Form.Control>
      {#snippet children({ props })}
        <Form.Label>Name</Form.Label>
        <Input {...props} bind:value={$values.name} placeholder="Amr Khaled" />
      {/snippet}
    </Form.Control>
    <Form.FieldErrors />
  </Form.Field>
</form>
