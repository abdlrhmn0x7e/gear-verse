<script lang="ts">
  import SaveIcon from "~icons/lucide/save";
  import XIcon from "~icons/lucide/x";
  import { MediaQuery } from "svelte/reactivity";
  import Spinner from "#lib/components/admin/spinner.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as Drawer from "#lib/components/ui/drawer/index.ts";
  import RenameGuestForm from "./rename-guest-form.svelte";

  /** Names a guest customer; opens over the order drawer it is rendered inside. */
  let {
    userId,
    defaultName,
    open = $bindable(false),
  }: { userId: number; defaultName: string; open?: boolean } = $props();

  const mobile = new MediaQuery("max-width: 767px");
  const formId = $props.id();
  let pending = $state(false);
</script>

<Drawer.Root bind:open swipeDirection={mobile.current ? "down" : "right"}>
  <Drawer.Content class="data-[side=right]:sm:max-w-md">
    <Drawer.Header>
      <Drawer.Title class="text-lg">Name this guest</Drawer.Title>
      <Drawer.Description>
        Guests check out without an account. The name shows on their orders
        here; they stay a guest until they sign up.
      </Drawer.Description>
    </Drawer.Header>
    <!-- remounts on open, so the field starts from the current recipient -->
    {#if open}
      <Drawer.Body class="pt-2">
        <RenameGuestForm
          {formId}
          {userId}
          {defaultName}
          bind:pending
          onDone={() => (open = false)}
        />
      </Drawer.Body>
    {/if}
    <Drawer.Footer class="flex-col-reverse sm:flex-row sm:justify-end">
      <Button variant="outline" onclick={() => (open = false)}>
        <XIcon data-icon="inline-start" />
        Cancel
      </Button>
      <Button type="submit" form={formId} disabled={pending}>
        {#if pending}
          <Spinner data-icon="inline-start" />
        {:else}
          <SaveIcon data-icon="inline-start" />
        {/if}
        Save
      </Button>
    </Drawer.Footer>
  </Drawer.Content>
</Drawer.Root>
