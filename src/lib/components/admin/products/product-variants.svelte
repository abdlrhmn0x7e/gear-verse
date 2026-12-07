<script lang="ts">
  import ChevronDownIcon from "~icons/lucide/chevron-down";
  import ChevronUpIcon from "~icons/lucide/chevron-up";
  import ImagePlusIcon from "~icons/lucide/image-plus";
  import { untrack } from "svelte";
  import { SvelteSet } from "svelte/reactivity";
  import {
    buildVariants,
    variantRowId,
    type ProductFormValues,
    type ProductOptionValues,
    type ProductVariantValues,
  } from "#lib/admin/products/product-form.ts";
  import type { ZodForm } from "#lib/admin/products/zod-form.svelte.ts";
  import PriceInput from "#lib/components/admin/inputs/price-input.svelte";
  import StoreImage from "#lib/components/store-image.svelte";
  import { NumberInput } from "#lib/components/ui/input/index.ts";
  import { Label } from "#lib/components/ui/label/index.ts";
  import * as Select from "#lib/components/ui/select/index.ts";
  import * as Table from "#lib/components/ui/table/index.ts";
  import { cn } from "#lib/utils/cn.ts";
  import type { z } from "zod";
  import VariantThumbnailPicker from "./variant-thumbnail-picker.svelte";

  /**
   * Every combination of the options' values, grouped by one option. The matrix is rebuilt half a second after the
   * options last change, keeping what was set on a combination that still exists, as the legacy form did.
   */
  let {
    form,
  }: { form: ZodForm<ProductFormValues, z.ZodType<unknown, ProductFormValues>> } =
    $props();

  let options = $state.raw<ProductOptionValues[]>([]);
  let built = false;
  $effect(() => {
    const next = $state.snapshot(form.values.options) as ProductOptionValues[];
    const rebuild = () => {
      options = next;
      form.values.variants = buildVariants(
        next,
        untrack(() => $state.snapshot(form.values.variants)) as
          | ProductVariantValues[]
          | undefined,
      );
    };
    // the first build runs at once, as legacy's did on mount
    if (!built) {
      built = true;
      return rebuild();
    }
    const timeout = setTimeout(rebuild, 500);
    return () => clearTimeout(timeout);
  });

  let picked = $state<string | null>(null);
  // the first option, when nothing is picked or the picked option was removed
  const groupBy = $derived(
    picked && options.some((o) => o.name === picked)
      ? picked
      : (options[0]?.name ?? "loading..."),
  );

  const variants = $derived(form.values.variants ?? []);
  const groups = $derived.by(() => {
    const groups = new Map<string, { variant: ProductVariantValues; index: number }[]>();
    variants.forEach((variant, index) => {
      const value = variant.optionValues[groupBy]?.value ?? "";
      groups.set(value, [...(groups.get(value) ?? []), { variant, index }]);
    });
    return [...groups];
  });

  const expanded = new SvelteSet<string>();
  const toggle = (id: string) =>
    expanded.has(id) ? expanded.delete(id) : expanded.add(id);
  // a row opens on a click anywhere but on a button in it
  const rowClick = (id: string) => (event: MouseEvent) => {
    if (!(event.target as Element).closest("button")) toggle(id);
  };

  const widths = { variant: 200, price: 150, stock: 50 };
  const width = (px: number) =>
    `width: ${px}px; min-width: ${px}px; max-width: ${px}px`;
</script>

{#if variants.length > 0}
  <div class="space-y-2">
    <div class="flex items-center gap-2 px-2">
      <Label class="font-medium text-muted-foreground">Group by</Label>
      <Select.Root
        type="single"
        value={groupBy}
        onValueChange={(value) => (picked = value)}
      >
        <Select.Trigger size="sm" aria-label="Group by">
          {groupBy}
        </Select.Trigger>
        <Select.Content>
          {#each options as option (option.id)}
            {#if option.name}
              <Select.Item value={option.name} label={option.name} />
            {/if}
          {/each}
        </Select.Content>
      </Select.Root>
    </div>

    <div
      class={cn(
        "border-t",
        form.error("variants", true) && "rounded-sm border border-destructive",
      )}
    >
      <Table.Root style="table-layout: fixed">
        <Table.Header>
          <Table.Row class="[&_th]:border-r-0">
            <Table.Head class="w-full" style={width(widths.variant)}>Variant</Table.Head>
            <Table.Head class="w-full" style={width(widths.price)}>Price</Table.Head>
            <Table.Head class="w-full" style={width(widths.stock)}>Stock</Table.Head>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {#each groups as [value, rows] (value)}
            {@const groupId = `groupBy:${value}`}
            {@const open = expanded.has(groupId)}
            {@const invalid = rows.some(({ index }) =>
              form.error(`variants.${index}.thumbnail`, true),
            )}
            <Table.Row
              onclick={rowClick(groupId)}
              class={cn("[&_td]:border-r-0", open && "bg-muted")}
            >
              <Table.Cell class="w-full" style={width(widths.variant)}>
                <div class="flex cursor-pointer items-center gap-2">
                  <div
                    class={cn(
                      "relative size-12",
                      invalid && "rounded-lg ring-2 ring-destructive",
                    )}
                  >
                    {#if !rows.some(({ variant }) => variant.thumbnail.url)}
                      <div
                        class="flex size-12 items-center justify-center overflow-hidden rounded-md border"
                      >
                        <ImagePlusIcon class="size-4" />
                      </div>
                    {/if}
                    {#each rows as { variant }, i (i)}
                      {#if variant.thumbnail.url}
                        <div
                          class="absolute top-0 left-0 size-12 overflow-hidden rounded-md border bg-white"
                          style="z-index: {i}; rotate: {i * 20}deg; scale: {1 - i * 0.1}"
                        >
                          <StoreImage
                            src={variant.thumbnail.url}
                            alt={variant.thumbnail.url}
                            width={96}
                            height={96}
                            class="size-full object-cover"
                          />
                        </div>
                      {/if}
                    {/each}
                  </div>
                  <div>
                    <p class="font-medium">{value || "option value"}</p>
                    <div class="flex items-center gap-2">
                      <p class="text-muted-foreground">{rows.length} variants</p>
                      {#if open}
                        <ChevronUpIcon class="size-4" />
                      {:else}
                        <ChevronDownIcon class="size-4" />
                      {/if}
                    </div>
                  </div>
                </div>
              </Table.Cell>
              <Table.Cell class="w-full" style={width(widths.price)}></Table.Cell>
              <Table.Cell class="w-full" style={width(widths.stock)}></Table.Cell>
            </Table.Row>

            {#if open}
              {#each rows as { variant, index } (variantRowId(variant, index))}
                {@render leaf(variant, index)}
              {/each}
            {/if}
          {/each}
        </Table.Body>
      </Table.Root>
    </div>
  </div>
{/if}

{#snippet leaf(variant: ProductVariantValues, index: number)}
  {@const id = variantRowId(variant, index)}
  {@const name = Object.values(variant.optionValues)
    .filter((option) => option.value !== variant.optionValues[groupBy]?.value)
    .map((option) => option.value)
    .join(", ")}
  {@const priceError = form.error(`variants.${index}.overridePrice`)}
  {@const stockError = form.error(`variants.${index}.stock`)}
  <Table.Row
    onclick={rowClick(id)}
    class={cn("[&_td]:border-r-0", expanded.has(id) && "bg-muted")}
  >
    <Table.Cell class="w-full" style={width(widths.variant)}>
      <div class="ml-4 flex items-center gap-2">
        <VariantThumbnailPicker
          url={variant.thumbnail.id ? variant.thumbnail.url : ""}
          invalid={!!form.error(`variants.${index}.thumbnail`, true)}
          onSelect={(media) => {
            const current = form.values.variants?.[index];
            if (current) current.thumbnail = { id: media.mediaId, url: media.url };
          }}
        />
        {name || "What did you expect?"}
      </div>
    </Table.Cell>
    <Table.Cell class="w-full" style={width(widths.price)}>
      <div class="grid gap-2" data-invalid={!!priceError}>
        <PriceInput
          aria-label="Price of {name || 'variant'}"
          placeholder={`${form.values.price}`}
          aria-invalid={!!priceError}
          bind:value={
            () => variant.overridePrice ?? "",
            (value) => (variant.overridePrice = value)
          }
        />
        {#if priceError}
          <p class="text-sm text-destructive">{priceError}</p>
        {/if}
      </div>
    </Table.Cell>
    <Table.Cell class="w-full" style={width(widths.stock)}>
      <div class="grid gap-2" data-invalid={!!stockError}>
        <NumberInput
          aria-label="Stock of {name || 'variant'}"
          placeholder="Stock"
          min={0}
          aria-invalid={!!stockError}
          bind:value={() => variant.stock ?? 0, (value) => (variant.stock = value ?? 0)}
        />
        {#if stockError}
          <p class="text-sm text-destructive">{stockError}</p>
        {/if}
      </div>
    </Table.Cell>
  </Table.Row>
{/snippet}
