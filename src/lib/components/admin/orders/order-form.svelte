<script lang="ts" module>
  /** The quantity column and the remove button, shared by the column labels and every row so they line up. */
  export const QUANTITY_COLUMN = "w-20 shrink-0 sm:w-24";
  export const REMOVE_COLUMN = "size-9 shrink-0";
</script>

<script lang="ts">
  import PackageOffIcon from "~icons/tabler/package-off";
  import PlusIcon from "~icons/lucide/plus";
  import Trash2Icon from "~icons/lucide/trash-2";
  import type { CreateAddressInput } from "#lib/schemas/entities/address.ts";
  import { untrack } from "svelte";
  import {
    changedFields,
    newOrderInput,
    newOrderItem,
    validateOrderForm,
    type OrderFormInput,
    type OrderFormValues,
  } from "#lib/admin/orders/order-form.ts";
  import AddressDialog from "#lib/components/checkout/add-address-dialog.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as Field from "#lib/components/ui/field/index.ts";
  import { Input, NumberInput } from "#lib/components/ui/input/index.ts";
  import * as RadioGroup from "#lib/components/ui/radio-group/index.ts";
  import AddressesCombobox from "./addresses-combobox.svelte";
  import CustomersCombobox, {
    type CustomerOption,
  } from "./customers-combobox.svelte";
  import ProductsCombobox, {
    type ProductOption,
  } from "./products-combobox.svelte";

  /**
   * Writes an order on a customer's behalf, or edits one. A new order submits every field; an edit submits only the
   * fields that changed, as legacy did. Validation shows after the first submit and follows each change after it.
   */
  let {
    formId,
    initial,
    selected,
    onSubmit,
    onEdit,
  }: {
    formId: string;
    /** The order being edited, as `findById` returns it; leave out for a new order. */
    initial?: OrderFormInput & {
      address: CreateAddressInput & { id: number };
      shippingFee: number | null;
    };
    /** How the order's current customer and items read, for the pickers that page through the full lists. */
    selected?: { customer?: CustomerOption | null; items?: ProductOption[] };
    onSubmit?: (values: OrderFormValues) => void;
    onEdit?: (values: Partial<OrderFormValues>) => void;
  } = $props();

  const PAYMENT_METHODS = [
    {
      id: "COD",
      title: "Cash on delivery",
      description: "Prepay shipping and pay the courier the rest in cash.",
    },
    {
      id: "ONLINE",
      title: "InstaPay or mobile wallet",
      description: "Pay in full before shipping.",
    },
  ] as const;

  const original = untrack(() => initial);
  const editing = !!original;
  const values = $state<OrderFormInput>(
    untrack(() => structuredClone($state.snapshot(initial) ?? newOrderInput())),
  );
  let editingAddress = $state<CreateAddressInput>();
  let addressOpen = $state(false);
  let createdAt = $state("");
  let submitted = $state(false);

  const result = $derived(validateOrderForm(values, editing));
  const errors = $derived(
    submitted && !result.success
      ? result.errors
      : ({} as Record<string, string[]>),
  );
  const fieldErrors = (path: string) =>
    errors[path]?.map((message) => ({ message }));

  function submit(event: SubmitEvent) {
    event.preventDefault();
    submitted = true;
    if (!result.success) return;
    if (original) onEdit?.(changedFields(result.data, values, original));
    else onSubmit?.(result.data);
  }
</script>

<form id={formId} onsubmit={submit} novalidate class="flex flex-col gap-8">
  <Field.Set class="min-w-0 gap-5">
    <Field.Legend>Customer</Field.Legend>
    <Field.Group class="gap-5">
      <Field.Field data-invalid={!!errors.userId} class="gap-2">
        <Field.Label for="order-customer">Name</Field.Label>
        <CustomersCombobox
          id="order-customer"
          value={values.userId}
          onValueChange={(userId: number) => {
            if (values.userId === userId) return;
            values.userId = userId;
            values.addressId = 0;
            values.addressEdit = undefined;
          }}
          selected={selected?.customer}
          aria-invalid={!!errors.userId}
        />
        <Field.Error errors={fieldErrors("userId")} />
      </Field.Field>
      <Field.Field data-invalid={!!errors.addressId} class="gap-2">
        <Field.Label for="order-address">Shipping address</Field.Label>
        <AddressesCombobox
          id="order-address"
          userId={values.userId}
          value={values.addressId}
          order={original}
          bind:edit={values.addressEdit}
          onEditAddress={(address: CreateAddressInput) => {
            editingAddress = address;
            addressOpen = true;
          }}
          onValueChange={(addressId: number) => {
            values.addressId = addressId;
            values.addressEdit = undefined;
          }}
          aria-invalid={!!errors.addressId}
        />
        <Field.Error errors={fieldErrors("addressId")} />
      </Field.Field>
    </Field.Group>
  </Field.Set>

  <!-- A legend can't share a row with the button (browsers lay it out apart from the set's content), so it names the
       set for assistive tech and a look-alike heading sits beside the button. min-w-0 because a fieldset is otherwise
       as wide as its content, and a long product name pushed the row out of the drawer -->
  <Field.Set class="min-w-0 gap-2">
    <Field.Legend class="sr-only">Items</Field.Legend>
    <div class="-mt-1 mb-1 flex items-center justify-between gap-4">
      <p aria-hidden="true" class="text-base font-medium">Items</p>
      <Button
        variant="outline"
        size="sm"
        type="button"
        onclick={() => values.items.push(newOrderItem())}
      >
        <PlusIcon data-icon="inline-start" />
        Add item
      </Button>
    </div>

    {#if values.items.length > 0}
      <div
        aria-hidden="true"
        class="flex gap-2 text-xs font-medium text-muted-foreground"
      >
        <span class="flex-1">Product</span>
        <span class={QUANTITY_COLUMN}>Quantity</span>
        <span class={REMOVE_COLUMN}></span>
      </div>

      <ul class="flex flex-col gap-2">
        {#each values.items as item, index (item)}
          {@const productError = errors[`items.${index}.productId`]}
          {@const quantityError = errors[`items.${index}.quantity`]}
          <li class="flex flex-col gap-1.5">
            <div class="flex items-start gap-2">
              <Field.Field
                data-invalid={!!productError}
                class="min-w-0 flex-1 gap-0"
              >
                <Field.Label for="order-item-{index}-product" class="sr-only">
                  Item {index + 1} product
                </Field.Label>
                <ProductsCombobox
                  id="order-item-{index}-product"
                  value={{
                    id: item.productId,
                    variantId: item.productVariantId ?? null,
                  }}
                  onValueChange={(next) => {
                    item.productId = next.id;
                    item.productVariantId = next.variantId;
                  }}
                  selected={selected?.items?.find(
                    (option) =>
                      option.productId === item.productId &&
                      option.productVariantId ===
                        (item.productVariantId ?? null),
                  )}
                  ariaInvalid={!!productError}
                />
              </Field.Field>
              <Field.Field
                data-invalid={!!quantityError}
                class="gap-0 {QUANTITY_COLUMN}"
              >
                <Field.Label for="items.{index}.quantity" class="sr-only">
                  Item {index + 1} quantity
                </Field.Label>
                <NumberInput
                  id="items.{index}.quantity"
                  bind:value={item.quantity}
                  aria-invalid={!!quantityError}
                  placeholder="1"
                />
              </Field.Field>
              <Button
                type="button"
                variant="destructive-ghost"
                size="icon"
                aria-label="Remove item {index + 1}"
                class={REMOVE_COLUMN}
                onclick={() => values.items.splice(index, 1)}
              >
                <Trash2Icon />
              </Button>
            </div>
            <Field.Error
              errors={[
                ...(fieldErrors(`items.${index}.productId`) ?? []),
                ...(fieldErrors(`items.${index}.quantity`) ?? []),
              ]}
            />
          </li>
        {/each}
      </ul>
    {:else}
      <div
        class="flex items-center gap-3 rounded-2xl border border-dashed px-4 py-3 text-sm text-muted-foreground"
      >
        <PackageOffIcon class="size-5 shrink-0" aria-hidden="true" />
        No items yet. Add the products this order ships.
      </div>
    {/if}
    <Field.Error errors={fieldErrors("items")} />
  </Field.Set>

  <Field.Set class="min-w-0 gap-2">
    <Field.Legend>Payment</Field.Legend>
    <RadioGroup.Root
      name="paymentMethod"
      bind:value={values.paymentMethod}
      class="grid gap-2 sm:grid-cols-2"
    >
      {#each PAYMENT_METHODS as paymentMethod (paymentMethod.id)}
        <!-- the plum edge and tint mark the choice on the white drawer, where the default tint barely shows -->
        <Field.Label
          for="order-payment-{paymentMethod.id}"
          class="has-data-checked:border-primary has-data-checked:bg-brand-subtle/60 dark:has-data-checked:bg-brand-subtle"
        >
          <Field.Field
            orientation="horizontal"
            data-invalid={!!errors.paymentMethod}
          >
            <Field.Content>
              <Field.Title>{paymentMethod.title}</Field.Title>
              <Field.Description>{paymentMethod.description}</Field.Description>
            </Field.Content>
            <RadioGroup.Item
              value={paymentMethod.id}
              id="order-payment-{paymentMethod.id}"
              aria-invalid={!!errors.paymentMethod}
            />
          </Field.Field>
        </Field.Label>
      {/each}
    </RadioGroup.Root>
    <Field.Error errors={fieldErrors("paymentMethod")} />
  </Field.Set>

  {#if !editing}
    <Field.Field data-invalid={!!errors.createdAt}>
      <Field.Label for="order-created-at">Order date</Field.Label>
      <!-- datetime-local is the admin's own time, so the browser turns it into the instant -->
      <Input
        type="datetime-local"
        id="order-created-at"
        bind:value={
          () => createdAt,
          (next) => {
            createdAt = next;
            values.createdAt = next ? new Date(next) : undefined;
          }
        }
        aria-invalid={!!errors.createdAt}
      />
      <Field.Description>
        For an order taken earlier. Leave it empty to use now.
      </Field.Description>
      <Field.Error errors={fieldErrors("createdAt")} />
    </Field.Field>
  {/if}

  <Field.Field data-invalid={!!errors.trackingNumber}>
    <Field.Label for="order-tracking-number">
      Aramex tracking number
    </Field.Label>
    <Input
      id="order-tracking-number"
      bind:value={
        () => values.trackingNumber ?? "",
        (next) => (values.trackingNumber = next)
      }
      inputmode="numeric"
      autocomplete="off"
      aria-invalid={!!errors.trackingNumber}
    />
    <Field.Description>
      The customer gets a Track your package button once the order is shipped.
    </Field.Description>
    <Field.Error errors={fieldErrors("trackingNumber")} />
  </Field.Field>
</form>

<!-- A mobile drawer renders in place, so keep its form outside the order form. -->
{#if original && editingAddress}
  <AddressDialog
    bind:open={addressOpen}
    initial={editingAddress}
    destination={{
      governorate: original.address.governorate,
      shippingFee: original.shippingFee,
    }}
    description="Changes apply only to this order when you save it. The customer’s saved addresses stay the same."
    submitLabel="Apply to order"
    pending={false}
    onSubmit={(address: CreateAddressInput) => {
      values.addressEdit = { expectedAddressId: original.address.id, address };
      addressOpen = false;
    }}
  />
{/if}
