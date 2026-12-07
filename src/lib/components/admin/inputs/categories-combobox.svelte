<script lang="ts">
  import ChevronRightIcon from "~icons/lucide/chevron-right";
  import PlusIcon from "~icons/lucide/plus";
  import TagIcon from "~icons/lucide/tag";
  import XCircleIcon from "~icons/lucide/x-circle";
  import { createQuery } from "@tanstack/svelte-query";
  import { flatCategories } from "#lib/admin/products/flat-categories.ts";
  import Spinner from "#lib/components/spinner.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as Collapsible from "#lib/components/ui/collapsible/index.ts";
  import * as Command from "#lib/components/ui/command/index.ts";
  import * as Popover from "#lib/components/ui/popover/index.ts";
  import { iconsMap } from "#lib/icons-map.ts";
  import type { CategoryTree } from "#lib/schemas/entities/category.ts";
  import { trpc } from "#lib/trpc.ts";

  /**
   * Picks one category from the admin's category tree, shown as its path ("Audio › IEMs"). `value` is the category
   * id, 0 or null for none. A parent opens on the chosen sub-category. Reads `admin.categories.findAll`, under the
   * query key `["admin", "categories", "findAll"]`. The footer adds a category in the categories page's drawer, loaded
   * on the first press.
   */
  let {
    value = $bindable(),
    onValueChange,
    class: className,
    ...restProps
  }: {
    value?: number | null;
    onValueChange?: (value: number) => void;
    class?: string;
    id?: string;
    "aria-invalid"?: boolean;
  } = $props();

  let open = $state(false);
  let adding = $state(false);
  // stays mounted once loaded, so the drawer can animate out
  let addLoaded = $state(false);

  const categories = createQuery(() => ({
    queryKey: ["admin", "categories", "findAll"],
    queryFn: () => trpc.admin.categories.queries.findAll.query(),
  }));
  const current = $derived(
    value
      ? flatCategories(categories.data ?? []).find((c) => c.id === value)
      : undefined,
  );

  function pick(id: number) {
    value = id;
    onValueChange?.(id);
  }

  const hasDescendant = (
    category: CategoryTree,
    id: number | null | undefined,
  ): boolean =>
    !!id &&
    (category.children ?? []).some(
      (child) => child.id === id || hasDescendant(child, id),
    );
</script>

{#snippet item(category: CategoryTree)}
  {@const Icon = iconsMap.get(category.icon)}
  {#if !category.children}
    <Command.Item
      value="{category.id}-{category.name}"
      data-checked={category.id === value}
      onSelect={() => pick(category.id)}
    >
      {#if Icon}<Icon />{/if}
      <span class="truncate">{category.name}</span>
    </Command.Item>
  {:else}
    <Collapsible.Root
      open={hasDescendant(category, value)}
      class="group/collapsible data-open:[&>div>button>svg:first-child]:rotate-90"
    >
      <Command.Item
        value="{category.id}-{category.name}"
        data-checked={category.id === value}
        onSelect={() => pick(category.id)}
      >
        <Collapsible.Trigger onclick={(event) => event.stopPropagation()}>
          <ChevronRightIcon class="transition-transform" />
        </Collapsible.Trigger>
        {#if Icon}<Icon />{/if}
        <span class="truncate">{category.name}</span>
      </Command.Item>
      <Collapsible.Content class="pl-6">
        {#each category.children as child (child.id)}
          {@render item(child)}
        {/each}
      </Collapsible.Content>
    </Collapsible.Root>
  {/if}
{/snippet}

{#if categories.isPending}
  <Command.Trigger class={className} disabled>
    <Spinner size="small" />
    <span class="truncate text-muted-foreground">Loading categories</span>
  </Command.Trigger>
{:else if !categories.data}
  <Command.Trigger class={className} aria-invalid disabled>
    <XCircleIcon class="text-destructive" />
    <span class="truncate">Couldn't load categories</span>
  </Command.Trigger>
{:else}
  <Popover.Root bind:open>
    <Popover.Trigger>
      {#snippet child({ props })}
        <Command.Trigger
          {...props}
          {...restProps}
          aria-expanded={open}
          class={className}
        >
          {#if value}
            <div
              class="flex min-w-0 items-center justify-start overflow-hidden"
            >
              {#each current?.path ?? [] as step, index (index)}
                {@const Icon = iconsMap.get(step.icon)}
                <div class="flex min-w-0 items-center justify-start">
                  {#if Icon}<Icon class="mr-1 size-4 shrink-0" />{/if}
                  <span class="truncate">{step.name}</span>
                  {#if index !== (current?.path.length ?? 0) - 1}
                    <ChevronRightIcon class="text-muted-foreground" />
                  {/if}
                </div>
              {/each}
            </div>
          {:else}
            <TagIcon class="text-muted-foreground" />
            <span class="truncate text-muted-foreground">
              Select a category
            </span>
          {/if}
        </Command.Trigger>
      {/snippet}
    </Popover.Trigger>
    <Popover.Content>
      <Command.Root>
        <Command.Input placeholder="Search categories" />
        <Command.List>
          <Command.Empty>No categories found</Command.Empty>
          <Command.Group>
            {#each categories.data as category (category.id)}
              {@render item(category)}
            {/each}
          </Command.Group>
        </Command.List>
      </Command.Root>
      <Command.Footer>
        <Button
          variant="ghost"
          onclick={() => {
            open = false;
            addLoaded = adding = true;
          }}
        >
          <PlusIcon data-icon="inline-start" />
          Add Category
        </Button>
      </Command.Footer>
    </Popover.Content>
  </Popover.Root>
  {#if addLoaded}
    {#await import("../../../../routes/admin/categories/category-drawer.svelte") then { default: CategoryDrawer }}
      <CategoryDrawer bind:open={adding} mode="add" tree={categories.data} />
    {/await}
  {/if}
{/if}
