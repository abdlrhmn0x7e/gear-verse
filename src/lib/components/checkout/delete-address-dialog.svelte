<script lang="ts">
  import { ParaglideMessage } from "@inlang/paraglide-js-svelte";
  import Trash2Icon from "~icons/lucide/trash-2";
  import XIcon from "~icons/lucide/x";
  import * as AlertDialog from "#lib/components/ui/alert-dialog/index.ts";
  import { m } from "#lib/paraglide/messages.js";

  /** Asks before deleting a saved address. Opened by the delete button on its row, which loads it on first press. */
  let {
    // renamed: the message's tags are called name and address
    address: row,
    open = $bindable(false),
    onConfirm,
  }: {
    address: { fullName: string; address: string };
    open?: boolean;
    onConfirm: () => void;
  } = $props();
</script>

<AlertDialog.Root bind:open>
  <AlertDialog.Content>
    <AlertDialog.Header>
      <AlertDialog.Title>{m.checkout_deleteAddress_title()}</AlertDialog.Title>
      <AlertDialog.Description>
        <ParaglideMessage message={m.checkout_deleteAddress_description}>
          {#snippet name()}<bdi>{row.fullName}</bdi>{/snippet}
          {#snippet address()}<bdi>{row.address}</bdi>{/snippet}
        </ParaglideMessage>
      </AlertDialog.Description>
    </AlertDialog.Header>
    <AlertDialog.Footer>
      <AlertDialog.Cancel>
        <XIcon data-icon="inline-start" />
        {m.checkout_deleteAddress_cancel()}
      </AlertDialog.Cancel>
      <!-- confirming dismisses the dialog, as legacy's action did; the delete runs first -->
      <AlertDialog.Action
        variant="destructive"
        onclick={() => {
          onConfirm();
          open = false;
        }}
      >
        <Trash2Icon data-icon="inline-start" />
        {m.checkout_deleteAddress_confirm()}
      </AlertDialog.Action>
    </AlertDialog.Footer>
  </AlertDialog.Content>
</AlertDialog.Root>
