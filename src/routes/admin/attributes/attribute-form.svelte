<script lang="ts" module>
  import CheckCheckIcon from "~icons/lucide/check-check";
  import CheckIcon from "~icons/lucide/check";
  import ToggleRightIcon from "~icons/lucide/toggle-right";
  import type z from "zod";
  import { createAttributeInputSchema } from "#lib/schemas/entities/attribute.ts";

  export type AttributeFormValues = z.infer<typeof createAttributeInputSchema>;

  const attributeTypes = [
    { name: "Select", value: "SELECT", icon: CheckIcon },
    { name: "Multi Select", value: "MULTISELECT", icon: CheckCheckIcon },
    { name: "Boolean", value: "BOOLEAN", icon: ToggleRightIcon },
  ] as const;
</script>

<script lang="ts">
  import { untrack } from "svelte";
  import { defaults, superForm } from "sveltekit-superforms";
  import { zod4 } from "sveltekit-superforms/adapters";
  import * as Field from "#lib/components/ui/field/index.ts";
  import { fieldVariants } from "#lib/components/ui/field/field.svelte";
  import * as Form from "#lib/components/ui/form/index.ts";
  import { Input } from "#lib/components/ui/input/index.ts";
  import * as Select from "#lib/components/ui/select/index.ts";

  let {
    formId,
    defaultValues,
    onSubmit,
  }: {
    /** For the submit button's `form`. */
    formId: string;
    defaultValues?: Partial<AttributeFormValues>;
    onSubmit: (values: AttributeFormValues) => void;
  } = $props();

  const schema = zod4(createAttributeInputSchema);
  const { initial, id } = untrack(() => ({
    initial: {
      name: defaultValues?.name ?? "",
      type: defaultValues?.type ?? ("MULTISELECT" as const),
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

  const selected = $derived(
    attributeTypes.find((type) => type.value === $values.type),
  );
</script>

<form id={formId} method="POST" use:enhance class="space-y-4">
  <Form.Field {form} name="name">
    <Form.Control>
      {#snippet children({ props })}
        <Form.Label>Name</Form.Label>
        <Input
          {...props}
          bind:value={$values.name}
          placeholder="Color"
          autocomplete="off"
        />
      {/snippet}
    </Form.Control>
    <Form.FieldErrors />
  </Form.Field>

  <Field.Group>
    <Form.Field
      {form}
      name="type"
      class={fieldVariants({ orientation: "responsive" })}
    >
      <Form.Control>
        {#snippet children({ props })}
          <Field.Content>
            <Form.Label>Attribute Type</Form.Label>
            <Form.Description>
              Select the type of attribute you want to create.
            </Form.Description>
            <Form.FieldErrors />
          </Field.Content>
          <Select.Root
            type="single"
            bind:value={$values.type}
            name={props.name}
          >
            <Select.Trigger {...props} class="min-w-[150px]">
              {#if selected}
                <div class="flex items-center gap-2">
                  <selected.icon />
                  <span class="capitalize">{selected.name}</span>
                </div>
              {:else}
                Select
              {/if}
            </Select.Trigger>
            <Select.Content>
              {#each attributeTypes as type (type.value)}
                <Select.Item value={type.value} label={type.name}>
                  <div class="flex items-center gap-2">
                    <type.icon />
                    <span class="capitalize">{type.name}</span>
                  </div>
                </Select.Item>
              {/each}
            </Select.Content>
          </Select.Root>
        {/snippet}
      </Form.Control>
    </Form.Field>
  </Field.Group>
</form>
