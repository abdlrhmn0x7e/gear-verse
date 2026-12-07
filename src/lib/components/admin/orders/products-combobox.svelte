<script lang="ts" module>
  /** What the trigger shows for an item. */
  export type ProductOption = {
    productId: number;
    productVariantId: number | null;
    title: string;
    thumbnailUrl: string | null;
    values: string[];
  };

  export type ProductComboboxValue = { id: number; variantId: number | null };
</script>

<script lang="ts">
  import CircleXIcon from "~icons/lucide/circle-x";
  import Gamepad2Icon from "~icons/lucide/gamepad-2";
  import {
    createInfiniteQuery,
    keepPreviousData,
  } from "@tanstack/svelte-query";
  import { onVisible } from "#lib/admin/orders/on-visible.ts";
  import Spinner from "#lib/components/spinner.svelte";
  import * as Avatar from "#lib/components/ui/avatar/index.ts";
  import { Badge } from "#lib/components/ui/badge/index.ts";
  import * as Command from "#lib/components/ui/command/index.ts";
  import * as Popover from "#lib/components/ui/popover/index.ts";
  import { debounced } from "#lib/hooks/debounced.svelte.ts";
  import { trpc } from "#lib/trpc.ts";

  type InventoryItem = ProductOption & { id: number; quantity: number };

  let {
    value,
    onValueChange,
    selected,
    id,
    ariaInvalid,
  }: {
    value: ProductComboboxValue;
    onValueChange: (value: ProductComboboxValue) => void;
    /** The item already on the order, shown until the list holds it; the list is paged, so it often doesn't. */
    selected?: ProductOption | null;
    id?: string;
    ariaInvalid?: boolean;
  } = $props();

  let open = $state(false);
  // an item picked from a later page or a search stays shown after the list changes
  let picked = $state<ProductOption | null>(null);
  let search = $state("");
  const query = debounced(() => search, 500);

  const inventory = createInfiniteQuery(() => {
    const input = { pageSize: 10, filters: { inventorySearch: query.current } };
    return {
      queryKey: ["admin", "inventoryItems", "getPage", input],
      queryFn: ({ pageParam }) =>
        trpc.admin.inventoryItems.queries.getPage.query({
          ...input,
          cursor: pageParam,
        }),
      initialPageParam: undefined as string | undefined,
      getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
      placeholderData: keepPreviousData,
    };
  });
  // the inventory pages by product; an order line is one of its items
  const items = $derived<InventoryItem[]>(
    inventory.data?.pages.flatMap((page) =>
      page.data.flatMap((product) =>
        product.items.map((item) => ({
          ...item,
          productId: product.id,
          title: product.title,
        })),
      ),
    ) ?? [],
  );
  const isSearching = $derived(
    inventory.isFetching && !inventory.isFetchingNextPage,
  );
  const current = $derived(
    [...items, picked, selected].find(
      (item) =>
        item?.productId === value.id &&
        (item.productVariantId ?? null) === value.variantId,
    ),
  );

  function choose(item: InventoryItem) {
    open = false;
    if (
      item.productId === value.id &&
      item.productVariantId === value.variantId
    ) {
      return;
    }
    picked = item;
    onValueChange({
      id: item.productId,
      variantId: item.productVariantId ?? null,
    });
  }
</script>

{#if inventory.isPending}
  <Command.Trigger {id} disabled>
    <Spinner />
    <span class="truncate text-muted-foreground">Loading items</span>
  </Command.Trigger>
{:else if inventory.isError}
  <Command.Trigger {id} aria-invalid="true" disabled>
    <CircleXIcon class="text-destructive" />
    <span class="truncate">Couldn't load items</span>
  </Command.Trigger>
{:else}
  <Popover.Root bind:open>
    <Popover.Trigger>
      {#snippet child({ props })}
        <Command.Trigger
          {...props}
          {id}
          aria-expanded={open}
          aria-invalid={ariaInvalid}
        >
          {#if current}
            <Avatar.Root class="size-5">
              <Avatar.Image src={current.thumbnailUrl ?? ""} alt="" />
              <Avatar.Fallback>{current.title?.charAt(0)}</Avatar.Fallback>
            </Avatar.Root>
            <span class="truncate">
              {current.title}
              {current.values.length > 0
                ? `· ${current.values.join(", ")}`
                : ""}
            </span>
          {:else}
            <Gamepad2Icon class="text-muted-foreground" />
            <span class="truncate text-muted-foreground">Select an item</span>
          {/if}
        </Command.Trigger>
      {/snippet}
    </Popover.Trigger>
    <Popover.Content>
      <!-- the server searches the inventory (SKU included), so the menu's own matching on the title stays off -->
      <Command.Root shouldFilter={false}>
        <Command.Input
          placeholder="Search items"
          bind:value={search}
          autocomplete="off"
          autocapitalize="none"
          autocorrect="off"
          spellcheck="false"
        />
        <Command.List>
          {#if isSearching}
            <div class="flex items-center justify-center py-6"><Spinner /></div>
          {:else}
            <Command.Empty>No items found</Command.Empty>
            <Command.Group>
              {#each items as item (item.id)}
                <Command.Item
                  value={`${item.productId}-${item.productVariantId}-${item.title}`}
                  data-checked={value.id === item.productId &&
                    value.variantId === item.productVariantId}
                  onSelect={() => choose(item)}
                >
                  <Avatar.Root class="size-8">
                    <Avatar.Image src={item.thumbnailUrl ?? ""} alt="" />
                    <Avatar.Fallback>{item.title?.charAt(0)}</Avatar.Fallback>
                  </Avatar.Root>
                  <div class="flex min-w-0 flex-col gap-1">
                    <p class="truncate">
                      {item.title}
                      <span class="font-normal text-muted-foreground">
                        · {item.quantity} available
                      </span>
                    </p>
                    {#if item.values.length > 0}
                      <div class="flex flex-wrap items-center gap-1">
                        {#each item.values as value (value)}
                          <Badge variant="outline">{value}</Badge>
                        {/each}
                      </div>
                    {/if}
                  </div>
                </Command.Item>
              {/each}
            </Command.Group>
            {#if inventory.hasNextPage}
              <div
                {@attach onVisible(() => void inventory.fetchNextPage())}
                class="flex items-center justify-center p-4"
              >
                <Spinner />
              </div>
            {/if}
          {/if}
        </Command.List>
      </Command.Root>
    </Popover.Content>
  </Popover.Root>
{/if}
