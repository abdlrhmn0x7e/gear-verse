<script lang="ts">
  import PlusIcon from "~icons/lucide/plus";
  import XIcon from "~icons/lucide/x";
  import { createMutation, useQueryClient } from "@tanstack/svelte-query";
  import { defaults, superForm } from "sveltekit-superforms";
  import { zod4 } from "sveltekit-superforms/adapters";
  import Spinner from "#lib/components/spinner.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as Dialog from "#lib/components/ui/dialog/index.ts";
  import * as Form from "#lib/components/ui/form/index.ts";
  import { Input } from "#lib/components/ui/input/index.ts";
  import { createAttributeValueInputSchema } from "#lib/schemas/entities/attribute-value.ts";
  import { trpc } from "#lib/trpc.ts";
  import { attributeValuesKey } from "./attributes.ts";

  /** Adds a value to an attribute, from inside its values popover. */
  let { attributeId }: { attributeId: number } = $props();

  const formId = $props.id();
  const queryClient = useQueryClient();
  let open = $state(false);

  const create = createMutation(() => ({
    mutationFn: (input: { value: string; attributeId: number }) =>
      trpc.admin.attributeValues.mutations.create.mutate(input),
    onSuccess: (_data, input) => {
      void queryClient.invalidateQueries({
        queryKey: attributeValuesKey(input.attributeId),
      });
      open = false;
      form.reset();
    },
  }));

  const schema = zod4(
    createAttributeValueInputSchema.omit({ attributeId: true }),
  );
  const form = superForm(defaults({ value: "" }, schema), {
    SPA: true,
    id: formId,
    validators: schema,
    resetForm: false,
    onUpdate: ({ form }) => {
      if (form.valid) create.mutate({ ...form.data, attributeId });
    },
  });
  const { form: values, enhance } = form;
</script>

<Dialog.Root bind:open>
  <Dialog.Trigger>
    {#snippet child({ props })}
      <Button {...props} variant="outline" size="sm">
        <PlusIcon data-icon="inline-start" />
        Add Value
      </Button>
    {/snippet}
  </Dialog.Trigger>
  <Dialog.Content>
    <Dialog.Header>
      <Dialog.Title>Add Attribute Value</Dialog.Title>
    </Dialog.Header>
    <Dialog.Body>
      <form id={formId} method="POST" use:enhance>
        <Form.Field {form} name="value">
          <Form.Control>
            {#snippet children({ props })}
              <Form.Label>Name</Form.Label>
              <Input {...props} bind:value={$values.value} placeholder="Red" />
            {/snippet}
          </Form.Control>
          <Form.FieldErrors />
        </Form.Field>
      </form>
    </Dialog.Body>
    <Dialog.Footer>
      <Dialog.Close>
        {#snippet child({ props })}
          <Button {...props} variant="outline">
            <XIcon data-icon="inline-start" />
            Cancel
          </Button>
        {/snippet}
      </Dialog.Close>
      <Button type="submit" form={formId} disabled={create.isPending}>
        {#if create.isPending}
          <Spinner size="small" data-icon="inline-start" />
        {:else}
          <PlusIcon data-icon="inline-start" />
        {/if}
        Add
      </Button>
    </Dialog.Footer>
  </Dialog.Content>
</Dialog.Root>
