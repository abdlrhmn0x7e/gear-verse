<script lang="ts">
  import SaveIcon from "~icons/lucide/save";
  import HomePlusIcon from "~icons/tabler/home-plus";
  import AddressForm from "#lib/components/forms/address-form.svelte";
  import type { CreateAddressInput } from "#lib/schemas/entities/address.ts";
  import Spinner from "#lib/components/spinner.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as DrawerDialog from "#lib/components/ui/drawer-dialog/index.ts";
  import { m } from "#lib/paraglide/messages.js";

  /** Shared by checkout and order edits. Supplying an address prefills the form. */
  let {
    open = $bindable(false),
    initial,
    destination,
    description,
    submitLabel,
    pending,
    onSubmit,
  }: {
    open?: boolean;
    initial?: CreateAddressInput;
    destination?: {
      governorate: CreateAddressInput["governorate"];
      shippingFee: number | null;
    };
    description?: string;
    submitLabel?: string;
    pending: boolean;
    onSubmit: (values: CreateAddressInput) => void;
  } = $props();
  const formId = $props.id();
</script>

<DrawerDialog.Root bind:open>
  <!-- the map makes the form taller than a laptop screen, so the dialog scrolls its body between a fixed header and
       footer -->
  <DrawerDialog.Content
    class="md:max-h-[calc(100dvh-2rem)] md:grid-rows-[auto_minmax(0,1fr)_auto]"
  >
    <DrawerDialog.Header>
      <DrawerDialog.Title>
        {initial
          ? m.orders_details_editAddress()
          : m.checkout_addAddress_title()}
      </DrawerDialog.Title>
      {#if description}
        <DrawerDialog.Description>{description}</DrawerDialog.Description>
      {/if}
    </DrawerDialog.Header>

    <DrawerDialog.Body
      class="md:-mx-6 md:-my-1 md:min-h-0 md:overflow-y-auto md:px-6 md:py-1"
    >
      {#if open}
        <AddressForm id={formId} {initial} {destination} {onSubmit} />
      {/if}
    </DrawerDialog.Body>

    <DrawerDialog.Footer>
      <Button type="submit" form={formId} disabled={pending}>
        {#if pending}
          <Spinner data-icon="inline-start" />
        {:else if initial}
          <SaveIcon data-icon="inline-start" />
        {:else}
          <HomePlusIcon data-icon="inline-start" />
        {/if}
        {submitLabel ?? m.checkout_addAddress_save()}
      </Button>
    </DrawerDialog.Footer>
  </DrawerDialog.Content>
</DrawerDialog.Root>
