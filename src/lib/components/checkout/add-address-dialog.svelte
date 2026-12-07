<script lang="ts">
  import HomePlusIcon from "~icons/tabler/home-plus";
  import AddressForm, {
    type AddressFormValues,
  } from "#lib/components/forms/address-form.svelte";
  import Spinner from "#lib/components/spinner.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as DrawerDialog from "#lib/components/ui/drawer-dialog/index.ts";
  import { m } from "#lib/paraglide/messages.js";

  /** The add-address form in a drawer on phones and a dialog above. Loaded on the first press of its button. */
  let {
    open = $bindable(false),
    pending,
    onSubmit,
  }: {
    open?: boolean;
    pending: boolean;
    onSubmit: (values: AddressFormValues) => void;
  } = $props();
</script>

<DrawerDialog.Root bind:open>
  <!-- the map makes the form taller than a laptop screen, so the dialog scrolls its body between a fixed header and
       footer -->
  <DrawerDialog.Content
    class="md:max-h-[calc(100dvh-2rem)] md:grid-rows-[auto_minmax(0,1fr)_auto]"
  >
    <DrawerDialog.Header>
      <DrawerDialog.Title>{m.checkout_addAddress_title()}</DrawerDialog.Title>
    </DrawerDialog.Header>

    <DrawerDialog.Body
      class="md:-mx-6 md:-my-1 md:min-h-0 md:overflow-y-auto md:px-6 md:py-1"
    >
      <AddressForm {onSubmit} />
    </DrawerDialog.Body>

    <DrawerDialog.Footer>
      <Button type="submit" form="address-form" disabled={pending}>
        {#if pending}
          <Spinner data-icon="inline-start" />
        {:else}
          <HomePlusIcon data-icon="inline-start" />
        {/if}
        {m.checkout_addAddress_save()}
      </Button>
    </DrawerDialog.Footer>
  </DrawerDialog.Content>
</DrawerDialog.Root>
