<script lang="ts">
  import * as Select from "#lib/components/ui/select/index.ts";
  import type { SortValue } from "#lib/listing/filters.ts";
  import { m } from "#lib/paraglide/messages.js";

  let {
    value,
    onChange,
  }: {
    value: SortValue | null;
    /** null for the default order */
    onChange: (value: SortValue | null) => void;
  } = $props();

  // the values are the sortBy URL param, so only the labels are translated
  const items = [
    { value: "default", label: m.products_sort_default() },
    { value: "newest", label: m.products_sort_newest() },
    { value: "oldest", label: m.products_sort_oldest() },
    { value: "price-asc", label: m.products_sort_priceAsc() },
    { value: "price-desc", label: m.products_sort_priceDesc() },
  ];
  const selected = $derived(value ?? "default");
</script>

<Select.Root
  type="single"
  {items}
  value={selected}
  onValueChange={(next) => {
    if (next && next !== selected) {
      onChange(next === "default" ? null : (next as SortValue));
    }
  }}
>
  <Select.Trigger aria-label={m.products_sort_label()} class="min-w-44">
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
