<script lang="ts">
  import { untrack } from "svelte";
  import { defaults, superForm } from "sveltekit-superforms";
  import { zod4 } from "sveltekit-superforms/adapters";
  import {
    FileDropzone,
    MediaStore,
    setMediaStore,
  } from "#lib/components/admin/media/index.ts";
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

  // the form's own store, so the logo is never mixed with a product form's media around it
  setMediaStore(
    new MediaStore({
      selected: untrack(() =>
        brand?.logo ? [{ mediaId: brand.logo.id, url: brand.logo.url }] : [],
      ),
      maxFiles: 1,
    }),
  );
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
    <FileDropzone
      showFiles
      uploadButtonVariant="outline"
      onChange={(media) => ($values.logoMediaId = media[0]?.mediaId)}
    />
    <Form.Description>
      Use a square image. It shows at small sizes next to product names.
    </Form.Description>
    <Form.FieldErrors />
  </Form.Field>
</form>
