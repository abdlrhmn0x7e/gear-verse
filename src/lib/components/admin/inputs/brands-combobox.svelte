<script lang="ts">
  import TargetIcon from "~icons/lucide/target";
  import XCircleIcon from "~icons/lucide/x-circle";
  import { createInfiniteQuery, keepPreviousData } from "@tanstack/svelte-query";
  import ImageWithFallback from "#lib/components/image-with-fallback.svelte";
  import LoadMore from "#lib/components/load-more.svelte";
  import Spinner from "#lib/components/spinner.svelte";
  import * as Command from "#lib/components/ui/command/index.ts";
  import * as Popover from "#lib/components/ui/popover/index.ts";
  import { trpc } from "#lib/trpc.ts";
  import AddBrandDrawer from "../../../../routes/admin/brands/add-brand-drawer.svelte";

  /**
   * Picks one brand, loading brands ten at a time as the list scrolls. `value` is the brand id, 0 for none; picking the
   * chosen brand again clears it. The footer adds a brand.
   */
  let {
    value = $bindable(0),
    onValueChange,
    disabled,
    class: className,
    ...restProps
  }: {
    value?: number;
    onValueChange?: (value: number) => void;
    disabled?: boolean;
    class?: string;
    id?: string;
    "aria-invalid"?: boolean;
  } = $props();

  let open = $state(false);
  let sentinel = $state<HTMLDivElement | null>(null);

  const brands = createInfiniteQuery(() => ({
    queryKey: ["admin", "brands", "getPage", "infinite", { pageSize: 10 }],
    queryFn: ({ pageParam }) =>
      trpc.admin.brands.queries.getPage.query({ pageSize: 10, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    placeholderData: keepPreviousData,
  }));
  const list = $derived(brands.data?.pages.flatMap((page) => page.data) ?? []);
  const selected = $derived(value ? list.find((brand) => brand.id === value) : undefined);

  $effect(() => {
    if (!sentinel) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting && brands.hasNextPage) void brands.fetchNextPage();
    });
    observer.observe(sentinel);
    return () => observer.disconnect();
  });

  function pick(id: number) {
    value = id === value ? 0 : id;
    onValueChange?.(value);
    open = false;
  }
</script>

{#if brands.isError}
  <Command.Trigger class={className} aria-invalid disabled>
    <XCircleIcon class="text-destructive" />
    <span class="truncate">Couldn't load brands</span>
  </Command.Trigger>
{:else if brands.isPending}
  <Command.Trigger class={className} disabled>
    <Spinner size="small" />
    <span class="truncate text-muted-foreground">Loading brands</span>
  </Command.Trigger>
{:else}
  <Popover.Root bind:open>
    <Popover.Trigger {disabled}>
      {#snippet child({ props })}
        <Command.Trigger {...props} {...restProps} aria-expanded={open} class={className}>
          {#if selected}
            <ImageWithFallback
              src={selected.logo?.url}
              alt=""
              class="size-5 shrink-0 overflow-hidden rounded-sm border bg-white"
              width={20}
              height={20}
            />
            <span class="truncate">{selected.name}</span>
          {:else}
            <TargetIcon class="text-muted-foreground" />
            <span class="truncate text-muted-foreground">Select a brand</span>
          {/if}
        </Command.Trigger>
      {/snippet}
    </Popover.Trigger>
    <Popover.Content>
      <Command.Root>
        <Command.Input placeholder="Search brands" />
        <Command.List>
          <Command.Empty>No brands found</Command.Empty>
          <Command.Group>
            {#each list as brand (brand.id)}
              <Command.Item
                value={brand.name}
                data-checked={value === brand.id}
                onSelect={() => pick(brand.id)}
              >
                <ImageWithFallback
                  src={brand.logo?.url}
                  alt=""
                  class="size-6 shrink-0 overflow-hidden rounded-sm border bg-white"
                  width={24}
                  height={24}
                />
                <span class="flex-1 truncate">{brand.name}</span>
              </Command.Item>
            {/each}
          </Command.Group>
          <LoadMore hasNextPage={brands.hasNextPage} bind:ref={sentinel} />
        </Command.List>
      </Command.Root>
      <Command.Footer>
        <AddBrandDrawer variant="ghost" />
      </Command.Footer>
    </Popover.Content>
  </Popover.Root>
{/if}
