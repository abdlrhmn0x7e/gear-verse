<script lang="ts" module>
  export type SortItem = { value: string; label: string };
</script>

<script lang="ts">
  import UnfoldMoreIcon from "~icons/hugeicons/unfold-more";
  import { fieldTriggerClassName } from "#lib/components/ui/select/field-trigger.ts";
  import type { SortValue } from "#lib/listing/filters.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { cn } from "#lib/utils/cn.ts";

  /**
   * The sort control. The page renders the select's trigger as a plain button; the menu (Bits Select and floating-ui,
   * about 30 KB) loads on hover or focus and opens on the first press.
   */
  let {
    value,
    onChange,
  }: {
    value: SortValue | null;
    /** null for the default order */
    onChange: (value: SortValue | null) => void;
  } = $props();

  // the values are the sortBy URL param, so only the labels are translated
  const items: SortItem[] = [
    { value: "default", label: m.products_sort_default() },
    { value: "newest", label: m.products_sort_newest() },
    { value: "oldest", label: m.products_sort_oldest() },
    { value: "price-asc", label: m.products_sort_priceAsc() },
    { value: "price-desc", label: m.products_sort_priceDesc() },
  ];
  const selected = $derived(value ?? "default");

  const loadSelect = () => import("./products-sort-select.svelte");
  let wanted = $state(false);
  const open = () => (wanted = true);
</script>

{#snippet staticTrigger()}
  <!-- aria-controls: no listbox exists until it opens, and Bits' trigger leaves it out while closed too -->
  <button
    type="button"
    data-slot="select-trigger"
    data-size="default"
    class={cn(
      fieldTriggerClassName,
      "*:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-1.5",
      "min-w-44",
    )}
    aria-label={m.products_sort_label()}
    role="combobox"
    aria-haspopup="listbox"
    aria-expanded="false"
    aria-controls={undefined}
    data-state="closed"
    onpointerenter={loadSelect}
    onfocus={loadSelect}
    onclick={open}
    onkeydown={(event) => {
      if (["ArrowDown", "ArrowUp"].includes(event.key)) {
        event.preventDefault();
        open();
      }
    }}
  >
    <span data-slot="select-value">
      {items.find((item) => item.value === selected)?.label ??
        m.products_sort_placeholder()}
    </span>
    <UnfoldMoreIcon
      stroke-width="2"
      class="pointer-events-none size-4 text-muted-foreground"
    />
  </button>
{/snippet}

{#if wanted}
  {#await loadSelect()}
    {@render staticTrigger()}
  {:then { default: ProductsSortSelect }}
    <ProductsSortSelect {items} {selected} {onChange} />
  {/await}
{:else}
  {@render staticTrigger()}
{/if}
