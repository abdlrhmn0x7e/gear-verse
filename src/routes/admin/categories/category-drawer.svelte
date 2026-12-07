<script lang="ts">
  import PlusIcon from "~icons/lucide/plus";
  import SaveIcon from "~icons/lucide/save";
  import TagIcon from "~icons/lucide/tag";
  import { createMutation, useQueryClient } from "@tanstack/svelte-query";
  import FormDrawer from "#lib/components/admin/form-drawer.svelte";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import type { CategoryTree } from "#lib/schemas/entities/category.ts";
  import { trpc } from "#lib/trpc.ts";
  import { categoriesKey, categoryArabicStatus } from "./categories.ts";
  import CategoryForm, {
    type CategoryFormValues,
  } from "./category-form.svelte";

  /**
   * Adds a category (under `parent` when given, else with a parent picker) or
   * edits `category`. One drawer serves the whole page.
   */
  let {
    open = $bindable(false),
    mode,
    category,
    parentId,
    parent,
    tree,
  }: {
    open?: boolean;
    mode: "add" | "edit";
    /** The category being edited. */
    category?: CategoryTree | null;
    /** The edited category's parent, sent back unchanged as legacy did. */
    parentId?: number;
    /** Adds a sub-category under it; the form leaves its picker out. */
    parent?: CategoryTree | null;
    /** For the parent picker when adding at the top. */
    tree: CategoryTree[];
  } = $props();

  const queryClient = useQueryClient();
  const formId = $props.id();

  // legacy refreshed findAll and findRoots; both live under this key
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["admin", "categories"] });

  const create = createMutation(() => ({
    mutationFn: (values: CategoryFormValues) =>
      trpc.admin.categories.mutations.create.mutate(values),
    onSuccess: () => {
      toast.success("Category created successfully");
      void invalidate();
      open = false;
    },
    onError: (error) =>
      toast.error(error.message || "Failed to create category"),
  }));

  const update = createMutation(() => ({
    mutationFn: (values: CategoryFormValues & { id: number }) =>
      trpc.admin.categories.mutations.update.mutate(values),
    onSuccess: () => {
      toast.success("Category updated successfully");
      void invalidate();
      open = false;
    },
    onError: (error) =>
      toast.error(error.message || "Couldn't save the category"),
  }));
</script>

{#if mode === "add"}
  <FormDrawer
    bind:open
    icon={TagIcon}
    title={parent ? "Add Sub-Category" : "Add Category"}
    description={parent
      ? `Add a new sub-category under ${parent.name}.`
      : "Add a new category to your store."}
    {formId}
    submitLabel="Create Category"
    submitIcon={PlusIcon}
    submitting={create.isPending}
  >
    <!-- a fresh form each time it opens, as legacy's drawer unmounted on close -->
    {#if open}
      <CategoryForm
        {formId}
        defaultValues={{ parent_id: parent?.id ?? null }}
        parents={parent ? undefined : tree}
        onSubmit={(values) => create.mutate(values)}
      />
    {/if}
  </FormDrawer>
{:else}
  <FormDrawer
    bind:open
    icon={TagIcon}
    title="Edit category"
    description="Update the name, icon, description or Arabic copy."
    {formId}
    submitLabel="Save changes"
    submitIcon={SaveIcon}
    submitting={update.isPending}
  >
    {#if open && category}
      {#key category.id}
        <CategoryForm
          {formId}
          defaultValues={{
            icon: category.icon,
            name: category.name,
            parent_id: parentId,
            description: category.description,
            name_ar: category.name_ar,
            description_ar: category.description_ar,
            cover_media_id: category.cover_media_id,
          }}
          defaultCover={category.cover_media_id && category.cover_url
            ? { mediaId: category.cover_media_id, url: category.cover_url }
            : undefined}
          saved={{
            id: category.id,
            arabicStatus: categoryArabicStatus(category),
            onArabicReviewed: () =>
              void queryClient.invalidateQueries({ queryKey: categoriesKey }),
          }}
          onSubmit={(values) => update.mutate({ id: category.id, ...values })}
        />
      {/key}
    {/if}
  </FormDrawer>
{/if}
