<script lang="ts" module>
  import type { SetOptions } from "#lib/query-state.svelte.ts";

  /** The filter params a panel reads and writes: brands, minPrice, maxPrice and any attribute param. */
  export type FilterParams = Record<string, unknown> & {
    set: (
      patch: Record<string, unknown>,
      options?: SetOptions,
    ) => Promise<void>;
  };
</script>

<script lang="ts">
  import type { Snippet } from "svelte";
  import FunnelXIcon from "~icons/lucide/funnel-x";
  import ImageWithFallback from "#lib/components/image-with-fallback.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { Label } from "#lib/components/ui/label/index.ts";
  import * as RadioGroup from "#lib/components/ui/radio-group/index.ts";
  import { Switch } from "#lib/components/ui/switch/index.ts";
  import { attributeParam } from "#lib/listing/filters.ts";
  import type { ListingFilters } from "#lib/listing/listing.server.ts";
  import { m } from "#lib/paraglide/messages.js";
  import FilterChip from "./filter-chip.svelte";
  import PriceFilter from "./price-filter.svelte";

  /** Attribute, brand and price filters; the store has no attributes, and its categories are the chips row. */
  let {
    filters,
    params,
    clearDisabled = false,
    onClear,
  }: {
    filters: ListingFilters;
    params: FilterParams;
    clearDisabled?: boolean;
    onClear: () => void;
  } = $props();

  function toggle(key: string, value: string) {
    const values = (params[key] as string[] | null) ?? [];
    const next = values.includes(value)
      ? values.filter((other) => other !== value)
      : [...values, value];
    void params.set({ [key]: next.length > 0 ? next : null });
  }
</script>

{#snippet section(title: string, children: Snippet)}
  <fieldset>
    <legend class="mb-4 text-sm font-medium">{title}</legend>
    {@render children()}
  </fieldset>
{/snippet}

<div class="flex flex-col gap-10">
  {#each filters.attributes as attribute (attribute.name)}
    {@const key = attributeParam(attribute.type, attribute.slug)}
    {#if attribute.type === "BOOLEAN"}
      {@const id = `attribute-${attribute.slug ?? "unknown-key"}-item`}
      <div class="flex items-center justify-between gap-2">
        <Label for={id}>{attribute.name ?? m.products_filters_unknownAttribute()}</Label>
        <Switch
          {id}
          checked={(params[key] as boolean | null) ?? false}
          onCheckedChange={(checked) => void params.set({ [key]: checked })}
        />
      </div>
    {:else}
      {#snippet values()}
        {#if attribute.type === "SELECT"}
          <RadioGroup.Root
            class="gap-3"
            value={(params[key] as string | null) ?? ""}
            onValueChange={(value) => void params.set({ [key]: value })}
          >
            {#each attribute.values as value (value.value)}
              {@const id = `attribute-${attribute.slug ?? "unknown-key"}-${value.slug}-item`}
              <div class="flex items-center space-x-2">
                <RadioGroup.Item value={value.slug} {id} />
                <Label for={id}>{value.value}</Label>
              </div>
            {/each}
          </RadioGroup.Root>
        {:else}
          <div class="flex flex-wrap gap-2">
            {#each attribute.values as value (value.value)}
              <FilterChip
                pressed={((params[key] as string[] | null) ?? []).includes(value.slug)}
                onPressedChange={() => toggle(key, value.slug)}
              >
                {value.value}
              </FilterChip>
            {/each}
          </div>
        {/if}
      {/snippet}
      {@render section(attribute.name ?? m.products_filters_attribute(), values)}
    {/if}
  {/each}

  {#snippet brands()}
    {#if filters.brands.length > 0}
      <div class="flex flex-wrap gap-2">
        {#each filters.brands as brand (brand.slug)}
          <FilterChip
            pressed={((params.brands as string[] | null) ?? []).includes(brand.slug)}
            onPressedChange={() => toggle("brands", brand.slug)}
            class="ps-1.5"
          >
            <ImageWithFallback
              src={brand.logo}
              alt=""
              width={48}
              height={48}
              class="size-6 rounded-full border-none bg-white"
            />
            <bdi>{brand.name}</bdi>
          </FilterChip>
        {/each}
      </div>
    {:else}
      <p class="text-sm text-muted-foreground">{m.products_filters_noBrands()}</p>
    {/if}
  {/snippet}
  {@render section(m.products_filters_brand(), brands)}

  {#snippet price()}
    <PriceFilter
      range={filters.priceRange}
      minPrice={params.minPrice as number | null}
      maxPrice={params.maxPrice as number | null}
      onChange={(minPrice, maxPrice, drag) =>
        void params.set({ minPrice, maxPrice }, { debounce: drag ? 300 : 0 })}
    />
  {/snippet}
  {@render section(m.products_filters_price(), price)}

  <Button
    variant="outline"
    class="self-start"
    disabled={clearDisabled}
    onclick={onClear}
  >
    <FunnelXIcon data-icon="inline-start" />
    {m.products_filters_clear()}
  </Button>
</div>
