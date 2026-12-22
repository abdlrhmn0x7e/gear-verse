<script lang="ts">
  import { GOVERNORATES } from "#lib/checkout/governorates.ts";
  import * as Select from "#lib/components/ui/select/index.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { getLocale } from "#lib/paraglide/runtime.js";
  import type { AddressGovernoratesEnum } from "#lib/schemas/entities/address.ts";

  /** Where the buyer lives, sent as `governorate`. Takes a `FormItem`'s control props. */
  let {
    value = $bindable(""),
    ...control
  }: {
    value?: string;
    id: string;
    "aria-invalid": boolean;
    "aria-describedby"?: string;
  } = $props();

  const governorates = Object.entries(GOVERNORATES)
    .map(([value, label]) => ({ value, label: label() }))
    .sort((a, b) => a.label.localeCompare(b.label, getLocale()));
</script>

<Select.Root type="single" name="governorate" items={governorates} bind:value>
  <Select.Trigger
    {...control}
    class="w-full pointer-coarse:data-[size=default]:h-11"
    data-placeholder={value ? undefined : ""}
  >
    {value
      ? GOVERNORATES[value as AddressGovernoratesEnum]()
      : m.checkout_addressForm_governoratePlaceholder()}
  </Select.Trigger>
  <Select.Content>
    {#each governorates as option (option.value)}
      <Select.Item value={option.value} label={option.label} />
    {/each}
  </Select.Content>
</Select.Root>
