<script lang="ts">
  import { tick, untrack, type Snippet } from "svelte";
  import ProductsCombobox, {
    type ProductComboboxValue,
  } from "#lib/components/admin/orders/products-combobox.svelte";
  import FormItem from "#lib/components/forms/form-item.svelte";
  import { Input } from "#lib/components/ui/input/index.ts";
  import { Label } from "#lib/components/ui/label/index.ts";
  import * as RadioGroup from "#lib/components/ui/radio-group/index.ts";
  import type { ReviewDetails } from "#lib/schemas/entities/reviews.ts";

  let {
    formId,
    pickProduct,
    initial,
    children,
    invalid = false,
    onSubmit,
  }: {
    formId: string;
    /** asks for the product first, and hands it to `onSubmit` */
    pickProduct: boolean;
    initial: ReviewDetails;
    /** more fields, under the product. `tried` is when to show what's missing in them. */
    children?: Snippet<[{ tried: boolean }]>;
    /** something is missing in `children` */
    invalid?: boolean;
    onSubmit: (details: ReviewDetails, productId: number) => void;
  } = $props();

  const values = $state(
    untrack(() => ({
      orderType: initial.orderType,
      // a date input holds "" for none
      confirmedOn: initial.confirmedOn ?? "",
      deliveredOn: initial.deliveredOn ?? "",
    })),
  );
  let picked = $state<ProductComboboxValue>({ id: 0, variantId: null });
  const productMissing = $derived(pickProduct && !picked.id);

  let tried = $state(false);
  const datesReversed = $derived(
    !!values.confirmedOn &&
      !!values.deliveredOn &&
      values.deliveredOn < values.confirmedOn,
  );

  const ORDER_TYPES = [
    { value: "IN_STOCK", label: "In stock" },
    { value: "BACKORDER", label: "Backorder" },
  ];
  // the admin's own day, as "2026-12-22"
  const today = new Date().toLocaleDateString("en-CA");
</script>

<form
  id={formId}
  class="space-y-5"
  onsubmit={async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    tried = true;
    if (productMissing || datesReversed || invalid) {
      await tick();
      form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      return;
    }
    onSubmit(
      {
        orderType: values.orderType,
        confirmedOn: values.confirmedOn || null,
        deliveredOn: values.deliveredOn || null,
      },
      picked.id,
    );
  }}
>
  {#if pickProduct}
    <FormItem
      id="{formId}-product"
      label="Product"
      error={tried && productMissing
        ? "Choose the product they bought"
        : undefined}
    >
      {#snippet children(control)}
        <ProductsCombobox
          id={control.id}
          ariaInvalid={control["aria-invalid"]}
          value={picked}
          onValueChange={(value) => (picked = value)}
        />
      {/snippet}
    </FormItem>
  {/if}

  {@render children?.({ tried })}

  <div class="grid gap-2">
    <span id="{formId}-type" class="text-sm font-medium">Order type</span>
    <RadioGroup.Root
      bind:value={values.orderType}
      aria-labelledby="{formId}-type"
      class="flex flex-wrap gap-6 py-1"
    >
      {#each ORDER_TYPES as type (type.value)}
        <Label class="font-normal">
          <RadioGroup.Item value={type.value} />
          {type.label}
        </Label>
      {/each}
    </RadioGroup.Root>
  </div>

  <div class="grid gap-4 sm:grid-cols-2">
    <FormItem
      id="{formId}-confirmed"
      label="Confirmed on"
      class="content-start"
    >
      {#snippet children(control)}
        <Input
          {...control}
          type="date"
          max={today}
          bind:value={values.confirmedOn}
        />
      {/snippet}
    </FormItem>
    <FormItem
      id="{formId}-delivered"
      label="Delivered on"
      error={datesReversed
        ? "The delivery can't be before the confirmation"
        : undefined}
      class="content-start"
    >
      {#snippet children(control)}
        <Input
          {...control}
          type="date"
          max={today}
          bind:value={values.deliveredOn}
        />
      {/snippet}
    </FormItem>
  </div>
  <p class="text-sm text-pretty text-muted-foreground">
    A backorder review shows the days between these dates. Leave one empty and
    it shows just “Backorder”. In-stock reviews never show days.
  </p>
</form>
