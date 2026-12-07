<script lang="ts">
  import { untrack } from "svelte";
  import { defaults, superForm } from "sveltekit-superforms";
  import { zod4 } from "sveltekit-superforms/adapters";
  import * as Form from "#lib/components/ui/form/index.ts";
  import { Input } from "#lib/components/ui/input/index.ts";
  import * as Select from "#lib/components/ui/select/index.ts";
  import {
    addressGovernoratesEnum,
    createAddressInputSchema,
    type CreateAddressInput,
  } from "#lib/schemas/entities/address.ts";
  import { humanizeString } from "#lib/utils/humanize-string.ts";

  /** The admin's address form: no map pin, Cairo to start with. */
  let {
    formId,
    onSubmit,
  }: { formId: string; onSubmit: (values: CreateAddressInput) => void } =
    $props();

  const governorates = addressGovernoratesEnum.options.map((governorate) => ({
    label: humanizeString(governorate, "snake"),
    value: governorate,
  }));

  const schema = zod4(createAddressInputSchema);
  const { initial, id } = untrack(() => ({
    initial: {
      fullName: "",
      phoneNumber: "",
      governorate: addressGovernoratesEnum.enum.CAIRO,
      city: "",
      address: "",
      buildingNameOrNumber: "",
      floor: "",
      apartment: "",
      additionalDetails: "",
      // what legacy's dialog sent for an address without a pin
      latitude: null,
      longitude: null,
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

{#snippet textField(
  name:
    | "fullName"
    | "city"
    | "address"
    | "buildingNameOrNumber"
    | "floor"
    | "apartment"
    | "additionalDetails",
  label: string,
  placeholder: string,
)}
  <Form.Field {form} {name}>
    <Form.Control>
      {#snippet children({ props })}
        <Form.Label>{label}</Form.Label>
        <Input
          {...props}
          bind:value={
            () => $values[name] ?? "", (value) => ($values[name] = value)
          }
          {placeholder}
        />
      {/snippet}
    </Form.Control>
    <Form.FieldErrors />
  </Form.Field>
{/snippet}

<form id={formId} method="POST" use:enhance class="space-y-4">
  {@render textField("fullName", "Full Name", "Mohammed Khamis")}

  <Form.Field {form} name="phoneNumber">
    <Form.Control>
      {#snippet children({ props })}
        <Form.Label>Phone Number</Form.Label>
        <div class="flex items-center gap-2">
          <Input
            value="🇪🇬 +20"
            class="w-24 shrink-0"
            disabled
            aria-hidden="true"
          />
          <Input
            {...props}
            bind:value={$values.phoneNumber}
            placeholder="01010101010"
          />
        </div>
      {/snippet}
    </Form.Control>
    <Form.FieldErrors />
  </Form.Field>

  <Form.Field {form} name="governorate">
    <Form.Control>
      {#snippet children({ props })}
        <Form.Label>Governorate</Form.Label>
        <Select.Root
          type="single"
          bind:value={$values.governorate}
          name={props.name}
        >
          <Select.Trigger {...props} class="w-full">
            {governorates.find((g) => g.value === $values.governorate)?.label ??
              "Select a governorate"}
          </Select.Trigger>
          <Select.Content>
            {#each governorates as governorate (governorate.value)}
              <Select.Item
                value={governorate.value}
                label={governorate.label}
              />
            {/each}
          </Select.Content>
        </Select.Root>
      {/snippet}
    </Form.Control>
    <Form.FieldErrors />
  </Form.Field>

  {@render textField("city", "City", "Nasr City")}
  {@render textField(
    "address",
    "Street name or number",
    "15 Abbas El Akkad St",
  )}
  {@render textField("buildingNameOrNumber", "Building number", "12")}

  <div class="grid grid-cols-2 gap-4">
    {@render textField("floor", "Floor (optional)", "3")}
    {@render textField("apartment", "Apartment (optional)", "5")}
  </div>

  {@render textField(
    "additionalDetails",
    "Landmark or directions (optional)",
    "Next to the pharmacy, gate 2",
  )}
</form>
