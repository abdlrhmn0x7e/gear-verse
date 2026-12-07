<script lang="ts">
  import { untrack } from "svelte";
  import { defaults, superForm } from "sveltekit-superforms";
  import { zod4 } from "sveltekit-superforms/adapters";
  import * as Form from "#lib/components/ui/form/index.ts";
  import { Input } from "#lib/components/ui/input/index.ts";
  import {
    createBrandInputSchema,
    type CreateBrandInput,
  } from "#lib/schemas/entities/brand.ts";
  import type { BrandRow } from "./brands.ts";

  let {
    formId,
    brand,
    onSubmit,
  }: {
    formId: string;
    /** The brand being edited; leave out to add one. */
    brand?: BrandRow;
    onSubmit: (values: CreateBrandInput) => void;
  } = $props();

  const schema = zod4(createBrandInputSchema);
  // the brand as the form opened on; validated in the browser only, the submit goes through tRPC
  const { initial, id } = untrack(() => ({
    initial: { name: brand?.name ?? "", logoMediaId: brand?.logo?.id },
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

<form id={formId} method="POST" use:enhance class="space-y-8">
  <Form.Field {form} name="name">
    <Form.Control>
      {#snippet children({ props })}
        <Form.Label>Name</Form.Label>
        <Input {...props} bind:value={$values.name} />
      {/snippet}
    </Form.Control>
    <Form.FieldErrors />
  </Form.Field>

  <Form.Field {form} name="logoMediaId">
    <Form.Control>
      {#snippet children({ props })}
        <Form.Label>Logo Image</Form.Label>
        <input {...props} type="hidden" value={$values.logoMediaId ?? ""} />
      {/snippet}
    </Form.Control>
    <!-- shortcut: shows the saved logo only; the upload picker comes with the media library (components/admin/media) -->
    {#if brand?.logo}
      <img
        src={brand.logo.url}
        alt=""
        class="size-20 rounded-lg border bg-white object-contain p-2"
      />
    {:else}
      <p class="text-sm text-muted-foreground">
        Logo upload arrives with the media library.
      </p>
    {/if}
    <Form.FieldErrors />
  </Form.Field>
</form>
