<script lang="ts">
  import Cancel01Icon from "~icons/hugeicons/cancel-01";
  import * as Popover from "#lib/components/ui/popover/index.ts";
  import { SvelteMap, SvelteSet } from "svelte/reactivity";
  import FilterOptions from "./filter-options.svelte";
  import type { FilterField, FilterOption } from "./types.ts";

  /** "Label | Value ×", the value opening the field's options. Reads like the admin's other filter pills. */
  let {
    field,
    values,
    open = $bindable(false),
    onChange,
    onRemove,
  }: {
    field: FilterField;
    values: string[];
    open?: boolean;
    onChange: (values: string[]) => void;
    onRemove: () => void;
  } = $props();

  // every option seen, so a value keeps its name after the list that showed it is gone
  const known = new SvelteMap<string, FilterOption>();
  const asked = new SvelteSet<string>();

  function learn(options: FilterOption[]) {
    for (const option of options) known.set(option.value, option);
  }

  const option = (value: string) =>
    known.get(value) ?? field.options?.find((o) => o.value === value);

  // values restored from the URL know only their ids
  $effect(() => {
    if (!field.resolveValues) return;
    const missing = values.filter((v) => !option(v) && !asked.has(v));
    if (missing.length === 0) return;
    for (const value of missing) asked.add(value);
    field.resolveValues(missing).then(learn, () => {});
  });

  const single = $derived(values.length === 1 ? option(values[0]!) : null);
  const valueText = $derived(
    values.length === 0
      ? "Select..."
      : values.length === 1
        ? (single?.label ?? values[0])
        : `${values.length} selected`,
  );

  function toggle(value: string) {
    onChange(
      values.includes(value)
        ? values.filter((v) => v !== value)
        : [...values, value],
    );
  }
</script>

<div
  data-slot="filter-chip"
  role="group"
  aria-label="{field.label} filter"
  class="surface-control inline-flex h-[30px] shrink-0 items-stretch rounded-full text-xs whitespace-nowrap"
>
  <span
    class="flex items-center gap-1.5 px-[9px] text-muted-foreground [&_svg]:size-3.5"
  >
    {#if field.icon}<field.icon />{/if}
    {field.label}
  </span>
  <span aria-hidden="true" class="w-px bg-foreground/8"></span>
  <Popover.Root bind:open>
    <Popover.Trigger
      aria-label="{field.label}: {valueText}"
      class="flex items-center gap-1.5 px-[9px] font-medium outline-none hover:bg-accent/60 focus-visible:bg-accent/60 data-[state=open]:bg-accent/60 [&_svg]:size-3.5 {values.length ===
      0
        ? 'text-muted-foreground'
        : ''}"
    >
      {#if single?.icon}<single.icon />{/if}
      {valueText}
    </Popover.Trigger>
    <Popover.Content align="start" class="w-72 p-0">
      <FilterOptions
        {field}
        selected={values}
        onToggle={toggle}
        onLoad={learn}
      />
    </Popover.Content>
  </Popover.Root>
  <span aria-hidden="true" class="w-px bg-foreground/8"></span>
  <button
    type="button"
    aria-label="Remove the {field.label} filter"
    class="flex items-center rounded-e-full ps-1.5 pe-2 text-muted-foreground outline-none hover:bg-accent/60 hover:text-foreground focus-visible:bg-accent/60 focus-visible:text-foreground"
    onclick={onRemove}
  >
    <Cancel01Icon stroke-width="2" class="size-3.5" />
  </button>
</div>
