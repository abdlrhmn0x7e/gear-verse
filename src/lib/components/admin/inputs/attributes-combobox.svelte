<script lang="ts">
  import UnfoldMoreIcon from "~icons/hugeicons/unfold-more";
  import XIcon from "~icons/lucide/x";
  import { createQuery } from "@tanstack/svelte-query";
  import { badgeVariants } from "#lib/components/ui/badge/index.ts";
  import * as Command from "#lib/components/ui/command/index.ts";
  import * as Popover from "#lib/components/ui/popover/index.ts";
  import { trpc } from "#lib/trpc.ts";
  import { cn } from "#lib/utils/cn.ts";

  /**
   * Picks any of a category's attribute values ("Driver - Dynamic"), shown as removable badges. `value` holds attribute
   * value ids. Off until a category is chosen.
   */
  let {
    value = $bindable([]),
    categoryId,
    onValueChange,
  }: {
    value?: number[];
    categoryId?: number | null;
    onValueChange?: (value: number[]) => void;
  } = $props();

  let open = $state(false);

  const attributes = createQuery(() => ({
    queryKey: [
      "admin",
      "attributes",
      "getCategoryAttributes",
      { categoryId: categoryId! },
    ],
    queryFn: () =>
      trpc.admin.attributes.queries.getCategoryAttributes.query({
        categoryId: categoryId!,
      }),
    enabled: Boolean(categoryId),
  }));

  const placeholder = $derived(
    !categoryId || !attributes.data
      ? "Select a category first"
      : attributes.data.length === 0
        ? "No attributes found for this category"
        : "Select attributes...",
  );
  const disabled = $derived(!categoryId || !attributes.data?.length);

  function set(next: number[]) {
    value = next;
    onValueChange?.(next);
  }
  const toggle = (id: number) =>
    set(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);
</script>

<Popover.Root bind:open>
  <span
    data-slot="input-control"
    class="relative inline-flex min-h-9 w-full rounded-[18px] surface-control text-base surface-field transition-[color,background-color,border-color,box-shadow] has-disabled:opacity-50 md:text-sm"
  >
    <div
      class="relative flex min-h-9 w-full flex-wrap items-center gap-1.5 rounded-[inherit] py-1 ps-4 pe-10 has-data-[slot=combobox-badge-item]:ps-1.5"
    >
      {#each value as id (id)}
        {@const attribute = attributes.data?.find((a) => a.valueId === id)}
        {#if attribute}
          <span
            data-slot="combobox-badge-item"
            class={cn(badgeVariants({ variant: "outline" }), "max-w-full px-2")}
          >
            <span class="truncate text-[13px] text-secondary-foreground">
              {attribute.name} - {attribute.value}
            </span>
            <button
              type="button"
              aria-label="Remove {attribute.name} - {attribute.value}"
              class="shrink-0 cursor-pointer rounded p-0.5 opacity-70 transition-opacity hover:opacity-100"
              onclick={() => toggle(id)}
            >
              <XIcon class="size-3" />
            </button>
          </span>
        {/if}
      {/each}
      <Popover.Trigger {disabled}>
        {#snippet child({ props })}
          <button
            {...props}
            type="button"
            class="min-w-20 flex-1 bg-transparent py-1 text-start text-muted-foreground outline-none disabled:cursor-not-allowed"
          >
            {placeholder}
            <UnfoldMoreIcon
              stroke-width="2"
              class="pointer-events-none absolute end-4 top-2.5 size-4"
            />
          </button>
        {/snippet}
      </Popover.Trigger>
    </div>
  </span>
  <Popover.Content>
    <Command.Root>
      <Command.Input placeholder="Search attributes" />
      <Command.List>
        <Command.Empty>No attributes found.</Command.Empty>
        <Command.Group>
          {#each attributes.data ?? [] as attribute (attribute.valueId)}
            <Command.Item
              value="{attribute.name}-{attribute.value}-{attribute.valueId}"
              data-checked={value.includes(attribute.valueId)}
              onSelect={() => toggle(attribute.valueId)}
            >
              {attribute.name} - {attribute.value}
            </Command.Item>
          {/each}
        </Command.Group>
      </Command.List>
    </Command.Root>
  </Popover.Content>
</Popover.Root>
