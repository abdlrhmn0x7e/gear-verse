<script lang="ts">
  import CheckIcon from "~icons/lucide/check";
  import GripVerticalIcon from "~icons/lucide/grip-vertical";
  import InfoIcon from "~icons/lucide/info";
  import PlusIcon from "~icons/lucide/plus";
  import Trash2Icon from "~icons/lucide/trash-2";
  import { tick } from "svelte";
  import { fade } from "svelte/transition";
  import type {
    ProductFormValues,
    ProductOptionValues,
  } from "#lib/admin/products/product-form.ts";
  import type { ZodForm } from "#lib/admin/products/zod-form.svelte.ts";
  import { Sortable } from "#lib/components/admin/sortable/index.ts";
  import { Badge } from "#lib/components/ui/badge/index.ts";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { Input } from "#lib/components/ui/input/index.ts";
  import { Label } from "#lib/components/ui/label/index.ts";
  import { generateRandomId } from "#lib/utils/generate-random-id.ts";
  import type { z } from "zod";

  /** The product's options and their values, each folded to a summary until opened. */
  let {
    form,
  }: { form: ZodForm<ProductFormValues, z.ZodType<unknown, ProductFormValues>> } =
    $props();

  let open = $state<number[]>([]);
  const crossfade = { duration: 150 };

  function addOption() {
    // the variants carry the stock from now on
    if (form.values.options.length === 0) form.values.inventory = undefined;
    const id = generateRandomId();
    form.values.options.push({
      id,
      name: "",
      values: [{ id: generateRandomId(), value: "" }],
    });
    open.push(id);
  }

  function removeOption(id: number) {
    // the last option gone, the product's own stock comes back as it opened
    if (form.values.options.length === 1) {
      form.values.inventory = $state.snapshot(form.defaults.inventory);
    }
    open = open.filter((i) => i !== id);
    form.values.options = form.values.options.filter((o) => o.id !== id);
  }

  function done(id: number) {
    const index = form.values.options.findIndex((o) => o.id === id);
    if (form.trigger(`options.${index}`)) open = open.filter((i) => i !== id);
  }

  async function addValue(option: ProductOptionValues, button: HTMLElement) {
    option.values.push({ id: generateRandomId(), value: "" });
    // focus the new value, as the legacy field array did
    await tick();
    const inputs = button
      .closest("[data-option-values]")
      ?.querySelectorAll<HTMLInputElement>("[data-value-input]");
    inputs?.[inputs.length - 1]?.focus();
  }
</script>

{#if form.values.options.length === 0}
  <div class="flex flex-col items-center gap-2 text-center text-muted-foreground">
    <InfoIcon class="size-8" />
    <p class="max-w-sm text-sm text-pretty">
      Options are used to group variants. For example, color, size,
      connectivity, etc.
    </p>
    <Button type="button" variant="outline" class="mt-4" onclick={addOption}>
      <PlusIcon data-icon="inline-start" />
      Add options
    </Button>
  </div>
{:else}
  <div class="space-y-3">
    <Sortable
      bind:items={() => form.values.options, (options) => (form.values.options = options)}
      getKey={(o) => o.id}
      getLabel={(o) => o.name || "Untitled option"}
      handle
      aria-label="Options"
      class="space-y-3"
      itemClass="group relative flex items-start gap-2 rounded-lg border bg-input-background pt-6 pr-2 pb-2 pl-4"
    >
      {#snippet item(option, { index, handle })}
        <!-- an option can't move while any option is open, as in legacy -->
        {#if open.length > 0}
          <button
            type="button"
            aria-label="Drag to reorder"
            disabled
            class="flex items-center justify-center rounded-md text-muted-foreground disabled:cursor-default disabled:opacity-50 [&_svg]:size-4"
          >
            <GripVerticalIcon />
          </button>
        {:else}
          {@render handle?.()}
        {/if}

        <div class="grid min-w-0 flex-1 *:col-start-1 *:row-start-1">
          {#if open.includes(option.id)}
            <div class="space-y-4" transition:fade={crossfade}>
              {@render fields(option, index)}

              <div class="flex items-center justify-between gap-2">
                <Button
                  type="button"
                  variant="destructive-outline"
                  size="sm"
                  onclick={() => removeOption(option.id)}
                >
                  <Trash2Icon data-icon="inline-start" />
                  Delete
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onclick={() => done(option.id)}
                >
                  <CheckIcon data-icon="inline-start" />
                  Done
                </Button>
              </div>
            </div>
          {:else}
            {@const previews = option.values.filter((v) => v.value.trim())}
            <button
              type="button"
              onclick={() => open.push(option.id)}
              transition:fade={crossfade}
              class="-mt-4 flex min-h-16 w-full flex-col items-start rounded-lg px-3 py-2 transition-colors hover:bg-foreground/6 dark:hover:bg-foreground/8"
            >
              <p class="font-medium">{option.name.trim() || "Untitled option"}</p>
              {#if previews.length > 0}
                <div class="flex flex-wrap gap-1 text-sm text-muted-foreground">
                  {#each previews as value (value.id)}
                    <Badge variant="outline">{value.value}</Badge>
                  {/each}
                </div>
              {:else}
                <p class="text-sm text-muted-foreground">No values yet</p>
              {/if}
            </button>
          {/if}
        </div>
      {/snippet}
    </Sortable>

    <Button type="button" variant="ghost" onclick={addOption}>
      <PlusIcon data-icon="inline-start" />
      Add Another Option
    </Button>
  </div>
{/if}

{#snippet fields(option: ProductOptionValues, index: number)}
  {@const nameId = `option-${option.id}-name`}
  {@const nameError = form.error(`options.${index}.name`)}
  <div class="space-y-4">
    <div class="grid gap-2">
      <Label for={nameId} class={nameError ? "text-destructive" : ""}>
        Option Name
      </Label>
      <Input id={nameId} bind:value={option.name} aria-invalid={!!nameError} />
    </div>

    <div class="space-y-2" data-option-values>
      <Label>Option Values</Label>
      <div class="space-y-2">
        {#if option.values.length === 0}
          <p class="ml-6 text-sm text-muted-foreground">
            No values yet. Add one below.
          </p>
        {/if}
        <Sortable
          bind:items={option.values}
          getKey={(v) => v.id}
          getLabel={(v) => v.value || "Empty value"}
          handle
          aria-label="{option.name || 'Option'} values"
          class="space-y-2"
          itemClass="group relative flex items-center gap-2"
        >
          {#snippet item(value, { index: valueIndex, handle })}
            {@const valueError = form.error(
              `options.${index}.values.${valueIndex}.value`,
            )}
            {@render handle?.()}
            <div class="relative flex-1">
              <Input
                data-value-input
                aria-label="Option value"
                placeholder={valueIndex === 0 ? "Some Value" : "Add Another Value"}
                bind:value={value.value}
                aria-invalid={!!valueError}
              />
              {#if option.values.length > 1}
                <button
                  type="button"
                  aria-label="Remove value"
                  class="absolute top-1/2 right-2 flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center text-muted-foreground transition-colors hover:text-destructive"
                  onclick={() =>
                    (option.values = option.values.filter((v) => v.id !== value.id))}
                >
                  <Trash2Icon class="size-4" />
                </button>
              {/if}
            </div>
          {/snippet}
        </Sortable>

        <div class="ml-6">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onclick={(event) => addValue(option, event.currentTarget)}
          >
            <PlusIcon data-icon="inline-start" />
            Add Value
          </Button>
        </div>
      </div>
    </div>
  </div>
{/snippet}
