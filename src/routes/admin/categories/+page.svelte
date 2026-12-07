<script lang="ts">
  import FolderIcon from "~icons/lucide/folder";
  import IconFolderX from "~icons/tabler/folder-x";
  import PlusIcon from "~icons/lucide/plus";
  import Trash2Icon from "~icons/lucide/trash-2";
  import {
    createMutation,
    createQuery,
    useQueryClient,
  } from "@tanstack/svelte-query";
  import ConfirmDialog from "#lib/components/admin/confirm-dialog.svelte";
  import PageLayout from "#lib/components/admin/page-layout.svelte";
  import SearchInput from "#lib/components/admin/search-input.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as Empty from "#lib/components/ui/empty/index.ts";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import type { CategoryTree as Category } from "#lib/schemas/entities/category.ts";
  import { trpc } from "#lib/trpc.ts";
  import { cn } from "#lib/utils/cn.ts";
  import { SvelteSet } from "svelte/reactivity";
  import {
    categoriesKey,
    categoryProductsKey,
    countCategories,
    filterCategories,
    findCategory,
    findParentCategory,
    moveCategory,
  } from "./categories.ts";
  import CategoryDetails from "./category-details.svelte";
  import CategoryDrawer from "./category-drawer.svelte";
  import { CategoryDrop, setCategoryDrop } from "./category-drop.svelte.ts";
  import CategoryTree from "./category-tree.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  const queryClient = useQueryClient();

  const categoriesQuery = createQuery(() => ({
    queryKey: categoriesKey,
    queryFn: () => trpc.admin.categories.queries.findAll.query(),
    initialData: data.categories,
  }));
  const categories = $derived(categoriesQuery.data ?? []);

  let selectedId = $state<number | null>(null);
  let search = $state("");

  // read from the latest tree, so an edit or a move shows straight away; open on the first category
  const selected = $derived(
    (selectedId !== null ? findCategory(categories, selectedId) : undefined) ??
      categories[0],
  );
  const parent = $derived(
    selected ? findParentCategory(categories, selected.id) : undefined,
  );
  const visible = $derived(filterCategories(categories, search));

  // in the order the category's page shows them by default
  const productsQuery = createQuery(() => ({
    queryKey: categoryProductsKey(selected?.id ?? 0),
    queryFn: () =>
      trpc.admin.products.queries.getByCategory.query({
        categoryId: selected!.id,
      }),
    enabled: selected !== undefined,
  }));

  // one drawer and one dialog for the page; the category stays set while they close
  let drawer = $state<"add" | "edit">("add");
  let drawerOpen = $state(false);
  let drawerCategory = $state<Category | null>(null);
  let deleting = $state<Category | null>(null);
  let deleteOpen = $state(false);

  function openAdd(under: Category | null) {
    drawerCategory = under;
    drawer = "add";
    drawerOpen = true;
  }
  function openEdit(category: Category) {
    drawerCategory = category;
    drawer = "edit";
    drawerOpen = true;
  }
  function openDelete(category: Category) {
    deleting = category;
    deleteOpen = true;
  }

  const move = createMutation(() => ({
    mutationFn: (input: { id: number; parent_id: number | null }) =>
      trpc.admin.categories.mutations.update.mutate(input),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: categoriesKey });
      return { previous: queryClient.getQueryData<Category[]>(categoriesKey) };
    },
    onError: (error, _input, context) => {
      queryClient.setQueryData(categoriesKey, context?.previous);
      toast.error(error.message || "Couldn't move the category");
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: ["admin", "categories"] }),
  }));

  const expanded = new SvelteSet<number>();

  function moveTo(id: number, parentId: number | null) {
    // the row lands at once, under its new parent unfolded; the list reloads after the save
    if (parentId !== null) expanded.add(parentId);
    queryClient.setQueryData<Category[]>(
      categoriesKey,
      (tree) => tree && moveCategory(tree, id, parentId),
    );
    move.mutate({ id, parent_id: parentId });
  }

  const drop = setCategoryDrop(
    new CategoryDrop({
      categories: () => categories,
      selectedId: () => selected?.id,
      onMove: moveTo,
    }),
  );
  const toRoot = $derived(
    drop.dragged?.kind === "category" && drop.accepts("root"),
  );

  const remove = createMutation(() => ({
    mutationFn: (input: { id: number }) =>
      trpc.admin.categories.mutations.delete.mutate(input),
    onSuccess: (_data, { id }) => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "categories"] });
      toast.success("Category deleted successfully");
      if (selected?.id === id) {
        selectedId = findParentCategory(categories, id)?.id ?? null;
      }
      deleteOpen = false;
    },
    onError: () =>
      toast.error("This category has products, please remove/move them first"),
  }));
</script>

<!-- the tree and the details each scroll on their own, so the page is pinned to the viewport -->
<PageLayout title="Categories" contentWidth="fill" contentClass="p-0">
  {#snippet actions()}
    <Button onclick={() => openAdd(null)}>
      <PlusIcon data-icon="inline-start" />
      Add Category
    </Button>
  {/snippet}

  <div class="flex min-h-0 flex-1 flex-col max-md:overflow-y-auto md:flex-row">
    <aside
      aria-label="Categories"
      class="relative flex shrink-0 flex-col max-md:border-b md:w-72 md:border-r"
    >
      <div class="flex admin-controls flex-col gap-3 px-4 pt-4 pb-3">
        <h2 class="text-sm font-medium">
          Categories
          <span class="ml-1.5 font-normal text-muted-foreground tabular-nums">
            {countCategories(categories)}
          </span>
        </h2>
        <SearchInput
          placeholder="Search categories"
          aria-label="Search categories"
          bind:value={search}
        />
      </div>

      <div
        class="flex min-h-0 flex-1 flex-col gap-px overflow-y-auto px-2 pb-4"
      >
        {#if visible.length === 0}
          <Empty.Root class="py-8">
            <Empty.Header>
              <Empty.Media variant="icon"><IconFolderX /></Empty.Media>
              <Empty.Title>
                {search.trim()
                  ? "No matching categories"
                  : "No categories found"}
              </Empty.Title>
              <Empty.Description>
                {search.trim()
                  ? "Try a different name."
                  : "Get started by adding your first category."}
              </Empty.Description>
            </Empty.Header>
          </Empty.Root>
        {:else}
          <CategoryTree
            {visible}
            searching={!!search.trim()}
            {expanded}
            selectedId={selected?.id}
            onSelect={(category) => (selectedId = category.id)}
            onAdd={openAdd}
            onEdit={openEdit}
            onDelete={openDelete}
          />
        {/if}
      </div>

      <!-- laid over the bottom of the pane, so showing it moves no rows -->
      <div
        data-drop-target="root"
        data-over={drop.over === "root" ? "" : undefined}
        aria-hidden="true"
        class={cn(
          "absolute inset-x-3 bottom-3 isolate flex h-12 items-center justify-center rounded-2xl border border-dashed bg-background text-sm text-muted-foreground transition-[opacity,translate] duration-200 ease-out motion-reduce:translate-y-0",
          "before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-2xl before:bg-accent before:opacity-0 before:ring-2 before:ring-primary/40 before:transition-opacity before:duration-150 before:ease-out data-over:text-foreground data-over:before:opacity-100",
          toRoot
            ? "translate-y-0 opacity-100"
            : "pointer-events-none translate-y-2 opacity-0",
        )}
      >
        Move to the root
      </div>
    </aside>

    <div class="min-w-0 flex-1 px-4 py-6 md:overflow-y-auto md:px-6">
      {#if selected}
        {#key selected.id}
          <CategoryDetails
            category={selected}
            {parent}
            products={productsQuery.data}
            isLoadingProducts={productsQuery.isPending}
            {categories}
            onSelect={(id) => (selectedId = id)}
            onAdd={() => openAdd(selected)}
            onEdit={() => openEdit(selected)}
            onDelete={() => openDelete(selected)}
          />
        {/key}
      {:else}
        <Empty.Root class="rounded-3xl bg-card py-16">
          <Empty.Header>
            <Empty.Media variant="icon"><FolderIcon /></Empty.Media>
            <Empty.Title>No category selected</Empty.Title>
            <Empty.Description>
              Pick a category from the list, or add your first one.
            </Empty.Description>
          </Empty.Header>
        </Empty.Root>
      {/if}
    </div>
  </div>
</PageLayout>

<CategoryDrawer
  bind:open={drawerOpen}
  mode={drawer}
  category={drawerCategory}
  parent={drawer === "add" ? drawerCategory : null}
  parentId={drawerCategory
    ? findParentCategory(categories, drawerCategory.id)?.id
    : undefined}
  tree={categories}
/>

<ConfirmDialog
  bind:open={deleteOpen}
  title="Delete {deleting?.name ?? 'category'}?"
  description="A category that still has products can't be deleted; move them first. This can't be undone."
  confirmLabel="Delete category"
  confirmIcon={Trash2Icon}
  pending={remove.isPending}
  onConfirm={() => deleting && remove.mutate({ id: deleting.id })}
/>
