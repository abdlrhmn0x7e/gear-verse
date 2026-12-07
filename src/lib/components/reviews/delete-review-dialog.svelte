<script lang="ts">
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as Dialog from "#lib/components/ui/dialog/index.ts";
  import { m } from "#lib/paraglide/messages.js";

  let {
    open = $bindable(false),
    pending,
    onConfirm,
  }: { open?: boolean; pending: boolean; onConfirm: () => void } = $props();
</script>

<Dialog.Root bind:open>
  <Dialog.Content role="alertdialog">
    <Dialog.Header>
      <Dialog.Title>{m.products_reviews_deleteDialog_title()}</Dialog.Title>
      <Dialog.Description>
        {m.products_reviews_deleteDialog_description()}
      </Dialog.Description>
    </Dialog.Header>
    <Dialog.Footer>
      <Button variant="outline" onclick={() => (open = false)}>
        {m.products_reviews_deleteDialog_cancel()}
      </Button>
      <Button disabled={pending} onclick={onConfirm}>
        {m.products_reviews_deleteDialog_confirm()}
      </Button>
    </Dialog.Footer>
  </Dialog.Content>
</Dialog.Root>
