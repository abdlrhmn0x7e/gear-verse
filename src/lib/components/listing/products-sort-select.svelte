<script lang="ts">
  import { onMount } from "svelte";
  import * as Select from "#lib/components/ui/select/index.ts";
  import type { SortValue } from "#lib/listing/filters.ts";
  import { m } from "#lib/paraglide/messages.js";
  import type { SortItem } from "./products-sort.svelte";

  /** The sort menu, mounted open in place of the static trigger the first time it is pressed. */
  let {
    items,
    selected,
    onChange,
  }: {
    items: SortItem[];
    selected: string;
    onChange: (value: SortValue | null) => void;
  } = $props();

  let open = $state(true);
  let trigger = $state<HTMLButtonElement | null>(null);
  // the static trigger it replaces had focus
  onMount(() => trigger?.focus());
</script>

<Select.Root
  type="single"
  {items}
  bind:open
  value={selected}
  onValueChange={(next) => {
    if (next && next !== selected) {
      onChange(next === "default" ? null : (next as SortValue));
    }
  }}
>
  <Select.Trigger
    bind:ref={trigger}
    aria-label={m.products_sort_label()}
    class="min-w-44"
  >
    <span data-slot="select-value">
      {items.find((item) => item.value === selected)?.label ??
        m.products_sort_placeholder()}
    </span>
  </Select.Trigger>
  <Select.Content align="end">
    {#each items as item (item.value)}
      <Select.Item value={item.value} label={item.label} />
    {/each}
  </Select.Content>
</Select.Root>
