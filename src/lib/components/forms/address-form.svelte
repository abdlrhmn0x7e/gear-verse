<script lang="ts" module>
  import type { CreateAddressInput } from "#lib/schemas/entities/address.ts";

  /** What the form submits: the parsed schema output, so the phone number is already in E.164. */
  export type AddressFormValues = CreateAddressInput;
</script>

<script lang="ts">
  import { tick, untrack } from "svelte";
  import { editedShippingFee } from "#lib/orders/address.ts";
  import { GOVERNORATES } from "#lib/checkout/governorates.ts";
  import { Input } from "#lib/components/ui/input/index.ts";
  import * as Select from "#lib/components/ui/select/index.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { getLocale } from "#lib/paraglide/runtime.js";
  import type { ReverseGeocodeResult } from "#lib/schemas/contracts/public/geocoding.ts";
  import {
    ADDRESS_ERRORS,
    addressGovernoratesEnum,
    createAddressInputSchema,
    type AddressGovernoratesEnum,
  } from "#lib/schemas/entities/address.ts";
  import { PHONE_NUMBER_ERRORS } from "#lib/schemas/phone-number.ts";
  import { SHIPPING_RATES } from "#lib/shipping-rates.ts";
  import { cn } from "#lib/utils/cn.ts";
  import { formatCurrency } from "#lib/utils/format-currency.ts";
  import FormItem from "./form-item.svelte";
  import LocationField from "./location-field.svelte";
  import type { Coordinates } from "./location.ts";

  /**
   * The delivery address form, shared by checkout and the admin. It validates with the schema the server checks, as
   * react-hook-form did here: every field on submit, then a field again each time it changes. Submit it with a button
   * that names its `id` in `form`.
   */
  let {
    id = "address-form",
    initial,
    destination,
    onSubmit,
    onGovernorateChange,
    class: className,
  }: {
    id?: string;
    initial?: AddressFormValues;
    destination?: {
      governorate: AddressGovernoratesEnum;
      shippingFee: number | null;
    };
    onSubmit: (values: AddressFormValues) => void;
    /** hears the governorate as it changes, `undefined` until one is picked */
    onGovernorateChange?: (
      governorate: AddressGovernoratesEnum | undefined,
    ) => void;
    class?: string;
  } = $props();

  // the schema keeps the server's English messages; each maps back to the message the customer reads it as
  const ERROR_MESSAGES: Record<string, () => string> = {
    [ADDRESS_ERRORS.fullNameRequired]:
      m.checkout_addressForm_errors_fullNameRequired,
    [ADDRESS_ERRORS.addressRequired]:
      m.checkout_addressForm_errors_addressRequired,
    [ADDRESS_ERRORS.buildingRequired]:
      m.checkout_addressForm_errors_buildingRequired,
    [ADDRESS_ERRORS.cityRequired]: m.checkout_addressForm_errors_cityRequired,
    [ADDRESS_ERRORS.governorateRequired]:
      m.checkout_addressForm_errors_governorateRequired,
    [PHONE_NUMBER_ERRORS.phoneRequired]:
      m.checkout_addressForm_errors_phoneRequired,
    [PHONE_NUMBER_ERRORS.phoneInvalid]:
      m.checkout_addressForm_errors_phoneInvalid,
  };

  type Values = {
    fullName: string;
    phoneNumber: string;
    governorate: AddressGovernoratesEnum | undefined;
    city: string;
    address: string;
    buildingNameOrNumber: string;
    floor: string;
    apartment: string;
    additionalDetails: string;
    latitude: number | null;
    longitude: number | null;
  };
  type Field = keyof Values;
  type TextField = Exclude<
    Field,
    "governorate" | "latitude" | "longitude" | "phoneNumber"
  >;
  type PrefillField = "governorate" | "city" | "address";

  const start = untrack(() => initial);
  const values = $state<Values>({
    fullName: start?.fullName ?? "",
    phoneNumber: start?.phoneNumber.replace(/^\+20/, "0") ?? "",
    governorate: start?.governorate,
    city: start?.city ?? "",
    address: start?.address ?? "",
    buildingNameOrNumber: start?.buildingNameOrNumber ?? "",
    floor: start?.floor ?? "",
    apartment: start?.apartment ?? "",
    additionalDetails: start?.additionalDetails ?? "",
    latitude: start?.latitude ?? null,
    longitude: start?.longitude ?? null,
  });
  const fee = $derived(
    values.governorate &&
      (destination
        ? editedShippingFee(
            destination.shippingFee,
            destination.governorate,
            values.governorate,
          )
        : SHIPPING_RATES[values.governorate]),
  );
  let errors = $state<Partial<Record<Field, string>>>({});
  let submitted = false;
  let form = $state<HTMLFormElement | null>(null);

  /** Every field's first error, as the resolver reported them. */
  function validate() {
    const result = createAddressInputSchema.safeParse(values);
    const found: Partial<Record<Field, string>> = {};
    for (const issue of result.error?.issues ?? []) {
      const field = issue.path[0] as Field;
      found[field] ??= ERROR_MESSAGES[issue.message]?.() ?? issue.message;
    }
    return { result, found };
  }

  function revalidate(field: Field) {
    const { found } = validate();
    errors = { ...errors, [field]: found[field] };
  }

  function set<F extends Field>(
    field: F,
    value: Values[F],
    { shouldValidate = submitted } = {},
  ) {
    values[field] = value;
    if (shouldValidate) revalidate(field);
  }

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    submitted = true;
    const { result, found } = validate();
    errors = found;
    if (result.success) {
      onSubmit(result.data);
      return;
    }
    await tick();
    form?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }

  $effect(() => {
    const governorate = values.governorate;
    untrack(() => onGovernorateChange?.(governorate));
  });

  const pin = $derived<Coordinates | null>(
    values.latitude != null && values.longitude != null
      ? { latitude: values.latitude, longitude: values.longitude }
      : null,
  );

  function handlePinChange(coordinates: Coordinates | null) {
    values.latitude = coordinates?.latitude ?? null;
    values.longitude = coordinates?.longitude ?? null;
  }

  // what the pin last filled in, so moving the pin can refresh its own guesses without touching anything the customer
  // typed
  const prefilled: Partial<Record<PrefillField, string>> = {};

  function canPrefill(field: PrefillField) {
    const current = values[field];
    return (
      current === "" ||
      current === prefilled[field] ||
      // the governorate starts empty, not as ""
      (field === "governorate" && current === undefined)
    );
  }

  function handleAddressFound({
    governorate,
    city,
    street,
  }: ReverseGeocodeResult) {
    const options = (field: PrefillField) => ({
      shouldValidate: !!errors[field],
    });

    if (governorate && canPrefill("governorate")) {
      set("governorate", governorate, options("governorate"));
      prefilled.governorate = governorate;
    }
    if (city && canPrefill("city")) {
      set("city", city, options("city"));
      prefilled.city = city;
    }
    if (street && canPrefill("address")) {
      set("address", street, options("address"));
      prefilled.address = street;
    }
  }

  const locale = getLocale();
  // alphabetical in the visitor's language; English keeps the enum's order
  const governorates = addressGovernoratesEnum.options
    .map((governorate) => ({
      label: GOVERNORATES[governorate](),
      value: governorate,
    }))
    .sort((a, b) => a.label.localeCompare(b.label, locale));

  // fields reach the 44px touch minimum on phones and keep the compact height with a mouse
  const touchField = "pointer-coarse:h-11";
  const uid = $props.id();
</script>

{#snippet textField(
  field: TextField,
  label: string,
  placeholder: string,
  attributes: {
    autocomplete:
      "name" | "address-level2" | "address-line1" | "address-line2" | "off";
    inputmode?: "numeric";
  },
)}
  <FormItem id="{uid}-{field}" {label} error={errors[field]}>
    {#snippet children(control)}
      <Input
        {...control}
        {...attributes}
        name={field}
        dir="auto"
        {placeholder}
        class={touchField}
        value={values[field]}
        oninput={(event) => set(field, event.currentTarget.value)}
      />
    {/snippet}
  </FormItem>
{/snippet}

<form
  bind:this={form}
  {id}
  novalidate
  onsubmit={handleSubmit}
  class={cn("space-y-4", className)}
>
  <p class="text-sm text-pretty text-muted-foreground">
    {m.checkout_addressForm_languageHint()}
  </p>

  {@render textField(
    "fullName",
    m.checkout_addressForm_fullName(),
    m.checkout_addressForm_fullNamePlaceholder(),
    { autocomplete: "name" },
  )}

  <FormItem
    id="{uid}-phoneNumber"
    label={m.checkout_addressForm_phone()}
    description={m.checkout_addressForm_phoneHint()}
    error={errors.phoneNumber}
  >
    {#snippet children(control)}
      <!-- a phone number reads left to right, country code first, in Arabic too -->
      <div class="flex items-center gap-2" dir="ltr">
        <Input
          value="🇪🇬 +20"
          aria-label={m.checkout_addressForm_countryCode()}
          class={cn("w-24 shrink-0", touchField)}
          disabled
        />
        <Input
          {...control}
          name="phoneNumber"
          type="tel"
          inputmode="tel"
          autocomplete="tel-national"
          placeholder={m.checkout_addressForm_phonePlaceholder()}
          class={touchField}
          value={values.phoneNumber}
          oninput={(event) => set("phoneNumber", event.currentTarget.value)}
        />
      </div>
    {/snippet}
  </FormItem>

  <LocationField
    value={pin}
    onChange={handlePinChange}
    onAddressFound={handleAddressFound}
  />

  <FormItem
    id="{uid}-governorate"
    label={m.checkout_addressForm_governorate()}
    description={values.governorate && fee != null
      ? m.checkout_addressForm_shippingFee({
          governorate: GOVERNORATES[values.governorate](),
          price: formatCurrency(fee),
        })
      : undefined}
    error={errors.governorate}
  >
    {#snippet children(control)}
      <Select.Root
        type="single"
        items={governorates}
        value={values.governorate ?? ""}
        onValueChange={(value) =>
          set("governorate", value as AddressGovernoratesEnum)}
      >
        <Select.Trigger
          {...control}
          class="w-full pointer-coarse:data-[size=default]:h-11"
          data-placeholder={values.governorate ? undefined : ""}
        >
          {values.governorate
            ? GOVERNORATES[values.governorate]()
            : m.checkout_addressForm_governoratePlaceholder()}
        </Select.Trigger>
        <Select.Content>
          {#each governorates as governorate (governorate.value)}
            <Select.Item value={governorate.value} label={governorate.label} />
          {/each}
        </Select.Content>
      </Select.Root>
    {/snippet}
  </FormItem>

  {@render textField(
    "city",
    m.checkout_addressForm_city(),
    m.checkout_addressForm_cityPlaceholder(),
    { autocomplete: "address-level2" },
  )}
  {@render textField(
    "address",
    m.checkout_addressForm_street(),
    m.checkout_addressForm_streetPlaceholder(),
    { autocomplete: "address-line1" },
  )}
  {@render textField(
    "buildingNameOrNumber",
    m.checkout_addressForm_building(),
    m.checkout_addressForm_buildingPlaceholder(),
    { autocomplete: "address-line2", inputmode: "numeric" },
  )}

  <div class="grid grid-cols-2 gap-4">
    {@render textField(
      "floor",
      m.checkout_addressForm_floor(),
      m.checkout_addressForm_floorPlaceholder(),
      { autocomplete: "off", inputmode: "numeric" },
    )}
    {@render textField(
      "apartment",
      m.checkout_addressForm_apartment(),
      m.checkout_addressForm_apartmentPlaceholder(),
      { autocomplete: "off", inputmode: "numeric" },
    )}
  </div>

  {@render textField(
    "additionalDetails",
    m.checkout_addressForm_additionalDetails(),
    m.checkout_addressForm_additionalDetailsPlaceholder(),
    { autocomplete: "off" },
  )}
</form>
