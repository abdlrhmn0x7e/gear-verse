<script lang="ts" module>
  import type { RouterOutput } from "#lib/trpc.ts";

  export type SavedAddress =
    RouterOutput["public"]["checkout"]["queries"]["getAddresses"][number];
</script>

<script lang="ts">
  import {
    createMutation,
    createQuery,
    useQueryClient,
  } from "@tanstack/svelte-query";
  import Trash2Icon from "~icons/lucide/trash-2";
  import HomePlusIcon from "~icons/tabler/home-plus";
  import AddressForm from "#lib/components/forms/address-form.svelte";
  import FormItem from "#lib/components/forms/form-item.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as Field from "#lib/components/ui/field/index.ts";
  import { Input } from "#lib/components/ui/input/index.ts";
  import * as RadioGroup from "#lib/components/ui/radio-group/index.ts";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import {
    PAYMENT_METHODS,
    type OrderPaymentMethod,
  } from "#lib/orders/status.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { getLocale } from "#lib/paraglide/runtime.js";
  import {
    checkoutEmailSchema,
    checkoutInputSchema,
    type CompleteCheckoutInput,
  } from "#lib/schemas/contracts/public/checkout.ts";
  import type {
    AddressGovernoratesEnum,
    CreateAddressInput,
  } from "#lib/schemas/entities/address.ts";
  import { SHIPPING_RATES } from "#lib/shipping-rates.ts";
  import { trpc } from "#lib/trpc.ts";
  import { customerErrorMessage } from "#lib/utils/customer-error-message.ts";
  import { formatCurrency } from "#lib/utils/format-currency.ts";

  const PAYMENT_OPTIONS = [
    { id: "COD", note: m.checkout_codNote },
    { id: "ONLINE", note: m.checkout_onlineNote },
  ] as const;

  let {
    paymentMethod = $bindable(),
    initialAddresses,
    initialEmail,
    onSubmit,
    onGovernorateChange,
  }: {
    paymentMethod: OrderPaymentMethod;
    /** the customer's saved addresses, loaded with the page */
    initialAddresses: SavedAddress[];
    initialEmail: string;
    onSubmit: (input: CompleteCheckoutInput) => void;
    /** the governorate the order would ship to, for the summary's shipping fee */
    onGovernorateChange: (governorate: AddressGovernoratesEnum | null) => void;
  } = $props();

  const ADDRESSES_KEY = ["public", "checkout", "getAddresses"];
  const queryClient = useQueryClient();
  const addresses = createQuery(() => ({
    queryKey: ADDRESSES_KEY,
    queryFn: () => trpc.public.checkout.queries.getAddresses.query(),
    initialData: initialAddresses,
  }));
  const list = $derived(addresses.data ?? []);

  // svelte-ignore state_referenced_locally
  let addressId = $state(initialAddresses[0]?.id ?? 0);
  let addressError = $state(false);
  let submitted = false;
  // svelte-ignore state_referenced_locally
  let email = $state(initialEmail);
  let emailField = $state<HTMLInputElement | null>(null);
  let emailChecked = $state(false);
  const parsedEmail = $derived(checkoutEmailSchema.safeParse(email));

  function submitOrder(
    address: { addressId: number } | { address: CreateAddressInput },
  ) {
    emailChecked = true;
    if (!parsedEmail.success) {
      emailField?.focus();
      return;
    }
    onSubmit({
      paymentMethod,
      email: parsedEmail.data,
      locale: getLocale(),
      ...address,
    });
  }

  const selectedGovernorate = $derived(
    list.find((address) => address.id === addressId)?.governorate,
  );
  $effect(() => {
    // with no saved address, the first-address form reports its governorate instead
    if (list.length) onGovernorateChange(selectedGovernorate ?? null);
  });

  function validate() {
    const result = checkoutInputSchema.shape.addressId.safeParse(addressId);
    addressError = !result.success;
    return result;
  }

  function selectAddress(id: number) {
    addressId = id;
    validate();
  }

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    submitted = true;
    const result = validate();
    if (result.success) submitOrder({ addressId: result.data });
  }

  const addAddress = createMutation(() => ({
    mutationFn: (values: CreateAddressInput) =>
      trpc.public.checkout.mutations.addAddress.mutate(values),
    onSuccess: (data: { id: number }) => {
      void queryClient.invalidateQueries({ queryKey: ADDRESSES_KEY });
      selectAddress(data.id);
      addOpen = false;
      toast.success(m.checkout_addAddress_added());
    },
    onError: (error: Parameters<typeof customerErrorMessage>[0]) => {
      toast.error(customerErrorMessage(error, m.checkout_addAddress_error()));
    },
  }));

  const deleteAddress = createMutation(() => ({
    mutationFn: (id: number) =>
      trpc.public.checkout.mutations.deleteAddress.mutate({ id }),
    onSuccess: (_: unknown, id: number) => {
      if (addressId === id) {
        // with none left the list gives way to the first-address form
        const next = list.find((address) => address.id !== id);
        addressId = next?.id ?? 0;
      }
      queryClient.setQueryData<SavedAddress[]>(ADDRESSES_KEY, (current) =>
        current?.filter((address) => address.id !== id),
      );
      void queryClient.invalidateQueries({ queryKey: ADDRESSES_KEY });
      toast.success(m.checkout_deleteAddress_deleted());
    },
    onError: (error: Parameters<typeof customerErrorMessage>[0]) => {
      toast.error(
        customerErrorMessage(error, m.checkout_deleteAddress_error()),
      );
    },
  }));

  // the dialogs load on their first press
  let addWanted = $state(false);
  let addOpen = $state(false);
  let deleting = $state<SavedAddress | null>(null);
  let deleteOpen = $state(false);
</script>

<div class="space-y-10">
  <section aria-labelledby="checkout-address-heading" class="space-y-4">
    <h2 id="checkout-address-heading" class="text-lg font-medium md:text-xl">
      {m.checkout_deliveryAddress()}
    </h2>

    {#if list.length === 0}
      <div class="rounded-3xl bg-card p-5 sm:p-6">
        <!-- takes the checkout form's id, so place order saves the address with the order -->
        <AddressForm
          id="checkout-form"
          onGovernorateChange={(
            governorate: AddressGovernoratesEnum | undefined,
          ) => onGovernorateChange(governorate ?? null)}
          onSubmit={(address: CreateAddressInput) => submitOrder({ address })}
        />
      </div>
    {:else}
      <form id="checkout-form" novalidate onsubmit={handleSubmit}>
        <Field.Set>
          <RadioGroup.Root
            name="addressId"
            value={addressId.toString()}
            onValueChange={(value) => {
              addressId = Number(value);
              if (submitted) validate();
            }}
            aria-labelledby="checkout-address-heading"
          >
            {#each list as address (address.id)}
              <!-- the delete button sits over the row, not in it: a label can't hold a second control -->
              <div class="relative">
                <Field.Label
                  for="checkout-address-{address.id}"
                  class="*:data-[slot=field]:pe-14"
                >
                  <Field.Field
                    orientation="horizontal"
                    data-invalid={addressError || undefined}
                  >
                    <Field.Content>
                      <!-- names and streets are often Arabic; isolating each keeps the phone number in place -->
                      <Field.Title>
                        <bdi>{address.fullName}</bdi> ·
                        <bdi dir="ltr">{address.phoneNumber}</bdi>
                      </Field.Title>
                      <Field.Description dir="auto">
                        {address.address}
                      </Field.Description>
                      <Field.Description>
                        {m.checkout_shippingFee({
                          price: formatCurrency(
                            SHIPPING_RATES[address.governorate],
                          ),
                        })}
                      </Field.Description>
                    </Field.Content>
                    <RadioGroup.Item
                      value={address.id.toString()}
                      id="checkout-address-{address.id}"
                      aria-invalid={addressError || undefined}
                    />
                  </Field.Field>
                </Field.Label>
                <Button
                  variant="destructive-ghost"
                  size="icon-sm"
                  class="absolute end-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                  aria-label={m.checkout_deleteAddress_label({
                    name: address.fullName,
                  })}
                  disabled={deleteAddress.isPending &&
                    deleteAddress.variables === address.id}
                  onclick={() => {
                    deleting = address;
                    deleteOpen = true;
                  }}
                >
                  <Trash2Icon />
                </Button>
              </div>
            {/each}
          </RadioGroup.Root>
          <!-- the one way to get here is no address picked; the schema's English stays the server's -->
          {#if addressError}
            <Field.Error>{m.checkout_selectAddress()}</Field.Error>
          {/if}
        </Field.Set>
      </form>

      <!-- outside the checkout form, so the dialog's own form never submits it -->
      <Button
        variant="outline"
        class="pointer-coarse:h-11"
        onclick={() => {
          addWanted = true;
          addOpen = true;
        }}
      >
        <HomePlusIcon data-icon="inline-start" />
        {m.checkout_addAnotherAddress()}
      </Button>
    {/if}
  </section>

  <FormItem
    id="checkout-email"
    label={m.checkout_email()}
    description={m.checkout_emailSharing()}
    error={emailChecked && !parsedEmail.success
      ? m.checkout_emailInvalid()
      : undefined}
  >
    {#snippet children(control)}
      <Input
        {...control}
        bind:ref={emailField}
        bind:value={email}
        form="checkout-form"
        type="email"
        name="email"
        autocomplete="email"
        dir="ltr"
        required
        onblur={() => (emailChecked = true)}
      />
    {/snippet}
  </FormItem>

  <section aria-labelledby="checkout-payment-heading" class="space-y-3">
    <h2 id="checkout-payment-heading" class="text-lg font-medium md:text-xl">
      {m.checkout_payment()}
    </h2>
    <p class="text-sm text-muted-foreground">{m.checkout_paymentNote()}</p>
    <RadioGroup.Root
      name="paymentMethod"
      bind:value={paymentMethod}
      aria-labelledby="checkout-payment-heading"
    >
      {#each PAYMENT_OPTIONS as { id, note } (id)}
        <Field.Label
          for="checkout-payment-{id}"
          class="has-data-checked:border-primary has-data-checked:bg-brand-subtle/60"
        >
          <Field.Field orientation="horizontal">
            <Field.Content>
              <Field.Title id="checkout-payment-{id}-title">
                {PAYMENT_METHODS[id].title()}
              </Field.Title>
              <Field.Description id="checkout-payment-{id}-note">
                {note()}
              </Field.Description>
            </Field.Content>
            <RadioGroup.Item
              id="checkout-payment-{id}"
              value={id}
              aria-labelledby="checkout-payment-{id}-title"
              aria-describedby="checkout-payment-{id}-note"
            />
          </Field.Field>
        </Field.Label>
      {/each}
    </RadioGroup.Root>
  </section>
</div>

{#if addWanted}
  {#await import("./add-address-dialog.svelte") then { default: AddAddressDialog }}
    <AddAddressDialog
      bind:open={addOpen}
      pending={addAddress.isPending}
      onSubmit={(values: CreateAddressInput) => addAddress.mutate(values)}
    />
  {/await}
{/if}

{#if deleting}
  {@const target = deleting}
  {#await import("./delete-address-dialog.svelte") then { default: DeleteAddressDialog }}
    <DeleteAddressDialog
      address={target}
      bind:open={deleteOpen}
      onConfirm={() => deleteAddress.mutate(target.id)}
    />
  {/await}
{/if}
