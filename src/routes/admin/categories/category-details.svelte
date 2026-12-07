<script lang="ts">
  import ArrowRightIcon from "~icons/lucide/arrow-right";
  import FolderIcon from "~icons/lucide/folder";
  import PencilIcon from "~icons/lucide/pencil";
  import PlusIcon from "~icons/lucide/plus";
  import Trash2Icon from "~icons/lucide/trash-2";
  import { createQuery } from "@tanstack/svelte-query";
  import type { Snippet } from "svelte";
  import { badgeVariants } from "#lib/components/ui/badge/index.ts";
  import { Button, buttonVariants } from "#lib/components/ui/button/index.ts";
  import { Skeleton } from "#lib/components/ui/skeleton/index.ts";
  import { iconsMap } from "#lib/icons-map.ts";
  import type { CategoryTree } from "#lib/schemas/entities/category.ts";
  import { trpc } from "#lib/trpc.ts";
  import { cn } from "#lib/utils/cn.ts";
  import { categoryAttributesKey } from "./categories.ts";
  import type { CategoryProduct } from "./categories.ts";
  import CategoryProducts from "./category-products.svelte";

  /** The selected category: what it is, where it sits, and what is filed under it. */
  let {
    category,
    parent,
    products,
    isLoadingProducts,
    categories,
    onSelect,
    onAdd,
    onEdit,
    onDelete,
  }: {
    category: CategoryTree;
    parent: CategoryTree | undefined;
    products: CategoryProduct[] | undefined;
    isLoadingProducts: boolean;
    categories: CategoryTree[];
    onSelect: (id: number) => void;
    onAdd: () => void;
    onEdit: () => void;
    onDelete: () => void;
  } = $props();

  const Icon = $derived(iconsMap.get(category.icon) ?? FolderIcon);
  const children = $derived(category.children ?? []);
  // date-fns' "d MMM yyyy", as legacy showed it (Intl's en-GB writes "Sept")
  const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
  const created = $derived.by(() => {
    const date = new Date(category.created_at);
    return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
  });

  const attributesQuery = createQuery(() => ({
    queryKey: categoryAttributesKey(category.id),
    queryFn: () =>
      trpc.admin.attributes.queries.getCategoryAttributes.query({
        categoryId: category.id,
      }),
  }));
  const attributes = $derived.by(() => {
    const byId = new Map<number, { name: string; values: string[] }>();
    for (const row of attributesQuery.data ?? []) {
      const attribute = byId.get(row.id) ?? { name: row.name, values: [] };
      attribute.values.push(row.value);
      byId.set(row.id, attribute);
    }
    return [...byId];
  });
</script>

{#snippet detail(label: string, content: Snippet, className = "")}
  <div class={className}>
    <dt class="text-xs text-muted-foreground">{label}</dt>
    <dd class="mt-1">{@render content()}</dd>
  </div>
{/snippet}

<div class="flex min-w-0 flex-col gap-8">
  <section class="flex flex-col gap-5" aria-label="Category details">
    <div class="flex flex-wrap items-start justify-between gap-4">
      <div class="flex min-w-0 items-center gap-3">
        <div
          class="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-muted text-foreground"
        >
          <Icon class="size-6" />
        </div>
        <div class="min-w-0">
          <h2 class="truncate text-xl font-medium tracking-tight">
            {category.name}
          </h2>
          <p class="truncate text-sm text-muted-foreground">
            {parent ? `Sub-category of ${parent.name}` : "Root category"}
          </p>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" onclick={onAdd}>
          <PlusIcon data-icon="inline-start" />
          Add sub-category
        </Button>
        <Button variant="outline" size="sm" onclick={onEdit}>
          <PencilIcon data-icon="inline-start" />
          Edit
        </Button>
        <Button variant="destructive-outline" size="sm" onclick={onDelete}>
          <Trash2Icon data-icon="inline-start" />
          Delete
        </Button>
      </div>
    </div>

    <dl
      class="grid gap-x-8 gap-y-4 rounded-2xl bg-card p-5 text-sm sm:grid-cols-2 xl:grid-cols-4"
    >
      {#snippet slug()}{category.slug}{/snippet}
      {@render detail("Slug", slug)}

      {#snippet icon()}
        <span class="flex items-center gap-1.5 capitalize">
          <Icon class="size-4 text-muted-foreground" />
          {category.icon.toLowerCase()}
        </span>
      {/snippet}
      {@render detail("Icon", icon)}

      {#snippet parentLink()}
        {#if parent}
          <button
            type="button"
            class="cursor-pointer underline-offset-4 hover:underline"
            onclick={() => onSelect(parent.id)}
          >
            {parent.name}
          </button>
        {:else}
          <span class="text-muted-foreground">None</span>
        {/if}
      {/snippet}
      {@render detail("Parent", parentLink)}

      {#snippet createdAt()}{created}{/snippet}
      {@render detail("Created", createdAt)}

      {#snippet productCount()}
        {#if products}{products.length}{:else}<Skeleton class="h-4 w-8" />{/if}
      {/snippet}
      {@render detail("Products", productCount)}

      {#snippet subCategories()}
        {#if children.length > 0}
          <div class="flex flex-wrap gap-1.5">
            {#each children as child (child.id)}
              <button
                type="button"
                class={cn(
                  badgeVariants({ variant: "outline" }),
                  "cursor-pointer",
                )}
                onclick={() => onSelect(child.id)}
              >
                {child.name}
              </button>
            {/each}
          </div>
        {:else}
          <span class="text-muted-foreground">None</span>
        {/if}
      {/snippet}
      {@render detail(
        "Sub-categories",
        subCategories,
        "sm:col-span-1 xl:col-span-3",
      )}
    </dl>
  </section>

  <section class="flex flex-col gap-4" aria-labelledby="category-attributes">
    <div class="flex flex-wrap items-end justify-between gap-2">
      <div>
        <h3 id="category-attributes" class="text-base font-medium">
          Attributes
        </h3>
        <p class="mt-0.5 text-sm text-muted-foreground">
          {parent
            ? "Inherited from the root category."
            : "Shared by this category and everything under it."}
        </p>
      </div>
      <a
        href="/admin/attributes"
        class={buttonVariants({ variant: "ghost", size: "sm" })}
      >
        Manage attributes
        <ArrowRightIcon data-icon="inline-end" />
      </a>
    </div>

    {#if attributesQuery.isPending}
      <div class="flex flex-wrap gap-2">
        {#each { length: 3 }, index (index)}
          <Skeleton class="h-14 w-40 rounded-2xl" />
        {/each}
      </div>
    {:else if attributes.length === 0}
      <p class="rounded-2xl bg-card px-5 py-4 text-sm text-muted-foreground">
        No attributes connected yet.
      </p>
    {:else}
      <ul class="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {#each attributes as [id, attribute] (id)}
          <li class="rounded-2xl bg-card px-4 py-3">
            <p class="text-sm font-medium">{attribute.name}</p>
            <p class="mt-0.5 truncate text-xs text-muted-foreground">
              {attribute.values.join(", ")}
            </p>
          </li>
        {/each}
      </ul>
    {/if}
  </section>

  <section class="flex flex-col gap-4" aria-labelledby="category-products">
    <div>
      <h3 id="category-products" class="text-base font-medium">Products</h3>
      <p class="mt-0.5 text-sm text-muted-foreground">
        Drag to set the order customers see on this category's page, or move a
        product to another category.
      </p>
    </div>

    <CategoryProducts
      categoryId={category.id}
      {products}
      isLoading={isLoadingProducts}
      {categories}
    />
  </section>
</div>
