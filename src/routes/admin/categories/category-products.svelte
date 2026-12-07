<script lang="ts">
  import IconShoppingBagX from "~icons/tabler/shopping-bag-x";
  import FolderInputIcon from "~icons/lucide/folder-input";
  import GripIcon from "~icons/lucide/grip";
  import { createMutation, useQueryClient } from "@tanstack/svelte-query";
  import { Sortable } from "#lib/components/admin/sortable/index.ts";
  import ImageWithFallback from "#lib/components/image-with-fallback.svelte";
  import * as DropdownMenu from "#lib/components/ui/dropdown-menu/index.ts";
  import * as Empty from "#lib/components/ui/empty/index.ts";
  import { Skeleton } from "#lib/components/ui/skeleton/index.ts";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import type { CategoryTree } from "#lib/schemas/entities/category.ts";
  import { trpc } from "#lib/trpc.ts";
  import {
    categoryProductsKey,
    flattenCategories,
    type CategoryProduct,
  } from "./categories.ts";
  import { getCategoryDrop } from "./category-drop.svelte.ts";

  /**
   * A category's products in the order its page shows them. Dragging (or Space
   * and the arrows on a grip) sets that order; dropping a product on a
   * category in the tree, or "Move to", files it under that category.
   */
  let {
    categoryId,
    products,
    isLoading,
    categories,
  }: {
    categoryId: number;
    products: CategoryProduct[] | undefined;
    isLoading: boolean;
    categories: CategoryTree[];
  } = $props();

  const queryClient = useQueryClient();
  const drop = getCategoryDrop();
  const dragged = (product: CategoryProduct) => ({
    kind: "product" as const,
    id: product.id,
    name: product.title,
  });
  const destinations = $derived(
    flattenCategories(categories).filter(
      ({ category }) => category.id !== categoryId,
    ),
  );

  const reorder = createMutation(() => ({
    mutationFn: (input: { categoryId: number; ids: number[] }) =>
      trpc.admin.products.mutations.reorderCategory.mutate(input),
    // one at a time, so a quick second drag can't land before the first
    scope: { id: "category-order" },
    onMutate: async ({ categoryId, ids }) => {
      const queryKey = categoryProductsKey(categoryId);
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<CategoryProduct[]>(queryKey);
      queryClient.setQueryData<CategoryProduct[]>(
        queryKey,
        (rows) =>
          rows && ids.flatMap((id) => rows.find((r) => r.id === id) ?? []),
      );
      return { previous };
    },
    onError: (_error, { categoryId }, context) => {
      queryClient.setQueryData(
        categoryProductsKey(categoryId),
        context?.previous,
      );
      toast.error("Couldn't save the new order");
    },
    onSettled: (_data, _error, { categoryId }) =>
      queryClient.invalidateQueries({
        queryKey: categoryProductsKey(categoryId),
      }),
  }));

  const move = createMutation(() => ({
    mutationFn: (input: { id: number; data: { categoryId: number } }) =>
      trpc.admin.products.mutations.editDeep.mutate(input),
    // the product leaves this category at once, and comes back if the save fails
    onMutate: async ({ id }) => {
      const queryKey = categoryProductsKey(categoryId);
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<CategoryProduct[]>(queryKey);
      queryClient.setQueryData<CategoryProduct[]>(queryKey, (rows) =>
        rows?.filter((row) => row.id !== id),
      );
      return { queryKey, previous };
    },
    onSuccess: () =>
      void queryClient.invalidateQueries({ queryKey: ["admin", "products"] }),
    onError: (error, _input, context) => {
      if (context) queryClient.setQueryData(context.queryKey, context.previous);
      toast.error(error.message || "Couldn't move the product");
    },
  }));
</script>

{#if isLoading}
  <div class="grid grid-cols-1 gap-3 lg:grid-cols-2 2xl:grid-cols-3">
    {#each { length: 6 }, index (index)}
      <div
        class="flex h-[4.5rem] items-center gap-3 rounded-2xl bg-card px-3 py-2 text-card-foreground"
      >
        <div class="flex items-center gap-3">
          <GripIcon class="size-4 text-muted-foreground" />
          <Skeleton class="size-14 rounded-xl" />
        </div>
        <div class="flex-1 space-y-1.5">
          <Skeleton class="h-4 w-2/3" />
          <div class="flex items-center gap-2">
            <Skeleton class="size-4 rounded-full" />
            <Skeleton class="h-4 w-16" />
          </div>
        </div>
      </div>
    {/each}
  </div>
{:else if !products || products.length === 0}
  <div class="flex size-full items-center justify-center">
    <Empty.Root>
      <Empty.Header>
        <Empty.Media variant="icon"><IconShoppingBagX /></Empty.Media>
        <Empty.Title>No products in this category</Empty.Title>
        <Empty.Description>
          Try another category or create a new product.
        </Empty.Description>
      </Empty.Header>
    </Empty.Root>
  </div>
{:else}
  <Sortable
    items={products}
    getKey={(product) => product.id}
    getLabel={(product) => product.title}
    orientation="grid"
    handle
    preview
    aria-label="Products in this category"
    class="grid grid-cols-1 gap-3 lg:grid-cols-2 2xl:grid-cols-3"
    itemClass="h-full rounded-2xl"
    handleClass="size-6 shrink-0"
    onReorder={(items) =>
      reorder.mutate({ categoryId, ids: items.map((product) => product.id) })}
    onDragOutside={(product, point) => drop.hover(dragged(product), point)}
    onDropOutside={(product, point) => {
      const target = drop.dropProduct(dragged(product), point);
      if (target === null) return false;
      move.mutate({ id: product.id, data: { categoryId: target } });
      return true;
    }}
  >
    {#snippet item(product, { index, handle })}
      <div
        class="relative flex h-full items-center gap-3 rounded-2xl bg-card py-2 pr-2 pl-2 text-card-foreground"
      >
        {@render handle?.()}
        <!-- the grid wraps into rows, so the number says where the product sits in the page's order -->
        <span
          class="min-w-4 text-center text-xs text-muted-foreground tabular-nums"
        >
          {index + 1}
        </span>
        <ImageWithFallback
          src={product.thumbnail.url}
          alt={product.title}
          width={112}
          height={112}
          class="size-14 shrink-0 rounded-xl text-muted-foreground [&>svg]:size-1/2"
        />
        <div class="min-w-0 flex-1 space-y-1">
          <p class="truncate text-sm font-medium">{product.title}</p>
          <div class="flex items-center gap-1.5 text-muted-foreground">
            <ImageWithFallback
              src={product.brand.logo?.url}
              alt={product.brand.name ?? "unknown brand"}
              width={16}
              height={16}
              class="size-4 rounded-full"
            />
            <span class="truncate text-xs">{product.brand.name}</span>
          </div>
        </div>
        <DropdownMenu.Root>
          <DropdownMenu.Trigger
            aria-label="Move {product.title} to another category"
            title="Move to another category"
            class="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <FolderInputIcon class="size-4" />
          </DropdownMenu.Trigger>
          <DropdownMenu.Content
            align="end"
            class="max-h-80 w-64 overflow-y-auto"
          >
            <DropdownMenu.Label>Move to</DropdownMenu.Label>
            <DropdownMenu.Separator />
            {#each destinations as { key, depth, category } (key)}
              <DropdownMenu.Item
                onSelect={() =>
                  move.mutate({
                    id: product.id,
                    data: { categoryId: category.id },
                  })}
              >
                <span
                  class="truncate"
                  style:padding-inline-start="{depth * 12}px"
                >
                  {category.name}
                </span>
              </DropdownMenu.Item>
            {/each}
          </DropdownMenu.Content>
        </DropdownMenu.Root>
      </div>
    {/snippet}
  </Sortable>
{/if}
