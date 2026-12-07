<script lang="ts">
  import Add01Icon from "~icons/hugeicons/add-01";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as Command from "#lib/components/ui/command/index.ts";
  import * as Popover from "#lib/components/ui/popover/index.ts";
  import { cn } from "#lib/utils/cn.ts";
  import FilterChip from "./filter-chip.svelte";
  import type { Filter, FilterField } from "./types.ts";

  /**
   * A row of filter chips with "Add filter" and "Clear". `value` is the filters in the URL; a chip reaches it only once
   * it has a value, so adding one doesn't refetch the list for nothing. Until then it is kept here, and survives the URL
   * changing under it. Each field is used once, since each search param holds one filter.
   */
  let {
    fields,
    value,
    onChange,
    showClear = false,
    class: className,
  }: {
    fields: FilterField[];
    value: Filter[];
    onChange: (filters: Filter[]) => void;
    showClear?: boolean;
    class?: string;
  } = $props();

  let drafts = $state<string[]>([]);
  let opened = $state<string | null>(null);
  let picking = $state(false);

  const chips = $derived(
    [
      ...value.map((filter) => filter.field),
      ...drafts.filter((id) => !value.some((filter) => filter.field === id)),
    ].flatMap((id) => {
      const field = fields.find((f) => f.id === id);
      if (!field) return [];
      const values = value.find((f) => f.field === id)?.values ?? [];
      return [{ field, values }];
    }),
  );

  function setValues(id: string, values: string[]) {
    // emptied, it stays as an unfinished chip
    if (values.length === 0 && !drafts.includes(id)) drafts = [...drafts, id];
    const others = value.filter((filter) => filter.field !== id);
    if (values.length === 0) return onChange(others);
    const index = value.findIndex((filter) => filter.field === id);
    const next = [...others];
    next.splice(index === -1 ? next.length : index, 0, { field: id, values });
    onChange(next);
  }

  function remove(id: string) {
    drafts = drafts.filter((d) => d !== id);
    if (value.some((filter) => filter.field === id)) {
      onChange(value.filter((filter) => filter.field !== id));
    }
  }

  function add(id: string) {
    picking = false;
    drafts = [...drafts, id];
    opened = id;
  }

  function clear() {
    drafts = [];
    onChange([]);
  }
</script>

<div
  data-slot="filters"
  class={cn("flex flex-wrap items-center gap-2", className)}
>
  {#each chips as chip (chip.field.id)}
    <FilterChip
      field={chip.field}
      values={chip.values}
      bind:open={
        () => opened === chip.field.id,
        (open) => (opened = open ? chip.field.id : null)
      }
      onChange={(values) => setValues(chip.field.id, values)}
      onRemove={() => remove(chip.field.id)}
    />
  {/each}

  <Popover.Root bind:open={picking}>
    <Popover.Trigger>
      {#snippet child({ props })}
        <Button
          {...props}
          variant="outline"
          size="sm"
          class="h-[30px] rounded-full text-xs"
        >
          <Add01Icon data-icon="inline-start" stroke-width="2" />
          Add filter
        </Button>
      {/snippet}
    </Popover.Trigger>
    <Popover.Content align="start" class="w-56 p-0">
      <Command.Root>
        <Command.Input placeholder="Filter by..." />
        <Command.List class="p-1.5">
          <Command.Empty>No fields.</Command.Empty>
          {#each fields as field (field.id)}
            <Command.Item
              value={field.label}
              disabled={chips.some((chip) => chip.field.id === field.id)}
              onSelect={() => add(field.id)}
            >
              {#if field.icon}<field.icon />{/if}
              {field.label}
            </Command.Item>
          {/each}
        </Command.List>
      </Command.Root>
    </Popover.Content>
  </Popover.Root>

  {#if showClear && chips.length > 0}
    <Button
      variant="ghost"
      size="sm"
      class="ms-auto h-[30px] rounded-full text-xs"
      onclick={clear}
    >
      Clear
    </Button>
  {/if}
</div>
