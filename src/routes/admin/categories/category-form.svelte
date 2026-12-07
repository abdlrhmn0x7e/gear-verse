<script lang="ts" module>
  import { categoryEntitySchema } from "#lib/schemas/entities/category.ts";

  const categoryFormSchema = categoryEntitySchema.omit({
    id: true,
    created_at: true,
    updated_at: true,
    slug: true,
  });
  export type CategoryFormValues = z.infer<typeof categoryFormSchema>;
</script>

<script lang="ts">
  import FolderIcon from "~icons/lucide/folder";
  import { untrack } from "svelte";
  import { defaults, superForm } from "sveltekit-superforms";
  import { zod4 } from "sveltekit-superforms/adapters";
  import type z from "zod";
  import type { ArabicStatus } from "#lib/arabic.ts";
  import ArabicStatusBadge from "#lib/components/admin/arabic-status-badge.svelte";
  import {
    FileDropzone,
    MediaStore,
    setMediaStore,
  } from "#lib/components/admin/media/index.ts";
  import MarkArabicReviewedButton from "#lib/components/admin/mark-arabic-reviewed-button.svelte";
  import * as Form from "#lib/components/ui/form/index.ts";
  import { Input } from "#lib/components/ui/input/index.ts";
  import * as Select from "#lib/components/ui/select/index.ts";
  import { Textarea } from "#lib/components/ui/textarea/index.ts";
  import { iconsMap } from "#lib/icons-map.ts";
  import type { CategoryTree } from "#lib/schemas/entities/category.ts";
  import { flattenCategories } from "./categories.ts";

  let {
    formId,
    defaultValues,
    defaultCover,
    parents,
    saved,
    onSubmit,
  }: {
    /** For the submit button's `form`; each open form gets its own. */
    formId: string;
    defaultValues: Partial<CategoryFormValues>;
    defaultCover?: { mediaId: number; url: string };
    /** The tree to pick a parent from; leave out when the parent is fixed. */
    parents?: CategoryTree[];
    /** The category as last saved, for the Arabic status; absent for a new one. */
    saved?: {
      id: number;
      arabicStatus: ArabicStatus;
      onArabicReviewed: () => void;
    };
    onSubmit: (values: CategoryFormValues) => void;
  } = $props();

  const schema = zod4(categoryFormSchema);
  const { initial, id, cover } = untrack(() => ({
    initial: {
      name: defaultValues.name ?? "",
      icon: defaultValues.icon ?? ("CABLES" as const),
      parent_id: defaultValues.parent_id ?? null,
      description: defaultValues.description ?? "",
      name_ar: defaultValues.name_ar ?? "",
      description_ar: defaultValues.description_ar ?? "",
      cover_media_id: defaultValues.cover_media_id ?? null,
    },
    id: formId,
    cover: defaultCover,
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

  setMediaStore(
    new MediaStore({ selected: cover ? [cover] : [], maxFiles: 1 }),
  );

  // only root categories get a home page tile
  const isRoot = $derived($values.parent_id == null);
  const SelectedIcon = $derived(iconsMap.get($values.icon) ?? FolderIcon);
  const parentOptions = $derived(parents ? flattenCategories(parents) : []);
  const parentName = $derived(
    parentOptions.find(({ category }) => category.id === $values.parent_id)
      ?.category.name ?? "None",
  );
  const arabicHeadingId = $props.id();
  const coverHeadingId = `${arabicHeadingId}-cover`;
</script>

<form id={formId} method="POST" use:enhance class="space-y-4">
  <div class="flex gap-2">
    <Form.Field {form} name="icon">
      <Form.Control>
        {#snippet children({ props })}
          <Select.Root
            type="single"
            bind:value={$values.icon}
            name={props.name}
          >
            <Select.Trigger
              {...props}
              aria-label="Category icon"
              class="w-16 gap-1 px-3"
            >
              <SelectedIcon />
            </Select.Trigger>
            <Select.Content class="max-h-[200px] overflow-y-auto">
              <Select.Group>
                {#each iconsMap as [key, Icon] (key)}
                  <Select.Item value={key} label={key.toLowerCase()}>
                    <Icon />
                    <span class="truncate">{key.toLowerCase()}</span>
                  </Select.Item>
                {/each}
              </Select.Group>
            </Select.Content>
          </Select.Root>
        {/snippet}
      </Form.Control>
      <Form.FieldErrors />
    </Form.Field>

    <Form.Field {form} name="name" class="w-full">
      <Form.Control>
        {#snippet children({ props })}
          <Input
            {...props}
            bind:value={$values.name}
            placeholder="Category Name"
            aria-label="Name"
          />
        {/snippet}
      </Form.Control>
      <Form.FieldErrors />
    </Form.Field>
  </div>

  <Form.Field {form} name="description">
    <Form.Control>
      {#snippet children({ props })}
        <Form.Label>Description (optional)</Form.Label>
        <Textarea
          {...props}
          bind:value={$values.description}
          class="h-24"
          placeholder="Shown under the category title and as its search snippet"
        />
      {/snippet}
    </Form.Control>
    <Form.FieldErrors />
  </Form.Field>

  {#if isRoot}
    <Form.Field {form} name="cover_media_id">
      <!-- a dropzone is no single control for Form.Label to point at, so the group carries the name -->
      <div role="group" aria-labelledby={coverHeadingId} class="space-y-2">
        <span
          id={coverHeadingId}
          class="block text-sm leading-none font-medium"
        >
          Homepage image (optional)
        </span>
        <FileDropzone
          showFiles
          uploadButtonVariant="outline"
          onChange={(media) =>
            ($values.cover_media_id = media[0]?.mediaId ?? null)}
        />
      </div>
      <Form.Description>
        Shown on the home page. Leave empty to use the newest product's photo.
      </Form.Description>
      <Form.FieldErrors />
    </Form.Field>
  {/if}

  <div
    role="group"
    aria-labelledby={arabicHeadingId}
    class="space-y-4 border-t pt-4"
  >
    <div class="flex min-h-8 items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <h3 id={arabicHeadingId} class="text-sm font-medium">Arabic</h3>
        <ArabicStatusBadge status={saved?.arabicStatus ?? "missing"} />
      </div>
      {#if saved?.arabicStatus === "draft"}
        <MarkArabicReviewedButton
          target="categories"
          id={saved.id}
          onReviewed={saved.onArabicReviewed}
        />
      {/if}
    </div>
    <Form.Field {form} name="name_ar">
      <Form.Control>
        {#snippet children({ props })}
          <Form.Label>Name (Arabic)</Form.Label>
          <Input {...props} dir="rtl" lang="ar" bind:value={$values.name_ar} />
        {/snippet}
      </Form.Control>
      <Form.FieldErrors />
    </Form.Field>
    <Form.Field {form} name="description_ar">
      <Form.Control>
        {#snippet children({ props })}
          <Form.Label>Description (Arabic)</Form.Label>
          <Textarea
            {...props}
            dir="rtl"
            lang="ar"
            bind:value={$values.description_ar}
            class="h-24"
          />
        {/snippet}
      </Form.Control>
      <Form.FieldErrors />
    </Form.Field>
  </div>

  {#if parents}
    <!-- shortcut: a select over the flattened tree; switch to the admin products port's categories combobox once merged -->
    <Form.Field {form} name="parent_id">
      <Form.Control>
        {#snippet children({ props })}
          <Form.Label>Parent Category (optional)</Form.Label>
          <Select.Root
            type="single"
            name={props.name}
            bind:value={
              () =>
                $values.parent_id == null ? "" : String($values.parent_id),
              (next) => ($values.parent_id = next ? Number(next) : null)
            }
          >
            <Select.Trigger {...props} class="w-full">
              {parentName}
            </Select.Trigger>
            <Select.Content class="max-h-72 overflow-y-auto">
              <Select.Item value="" label="None">None</Select.Item>
              {#each parentOptions as { key, depth, category } (key)}
                <Select.Item value={key} label={category.name}>
                  <span style:padding-inline-start="{depth * 12}px">
                    {category.name}
                  </span>
                </Select.Item>
              {/each}
            </Select.Content>
          </Select.Root>
        {/snippet}
      </Form.Control>
      <Form.FieldErrors />
    </Form.Field>
  {/if}
</form>
