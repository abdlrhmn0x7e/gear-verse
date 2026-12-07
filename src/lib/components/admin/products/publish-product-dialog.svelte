<script lang="ts">
  import PowerOffIcon from "~icons/lucide/power-off";
  import RadioTowerIcon from "~icons/lucide/radio-tower";
  import { createMutation, useQueryClient } from "@tanstack/svelte-query";
  import ConfirmDialog from "#lib/components/admin/confirm-dialog.svelte";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import { trpc } from "#lib/trpc.ts";

  /** Asks before taking a product live or off the store; `onDone` runs once it is saved. */
  let {
    id,
    published,
    open = $bindable(false),
    onDone,
  }: {
    id: number | null;
    published: boolean;
    open?: boolean;
    onDone?: () => void;
  } = $props();

  const queryClient = useQueryClient();

  const publish = createMutation(() => ({
    mutationFn: (input: { id: number; data: { published: boolean } }) =>
      trpc.admin.products.mutations.editDeep.mutate(input),
    onSuccess: () => {
      open = false;
      onDone?.();
      void queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
    },
    onError: (error) =>
      toast.error(error.message || "Couldn't update the product"),
  }));
</script>

<ConfirmDialog
  bind:open
  variant="default"
  title="Are you absolutely sure?"
  description={published
    ? "Are you sure you want to unpublish this product? (It will be removed from the website)"
    : "Are you sure you want to publish this product? (It will be added to the website)"}
  confirmLabel={published ? "Unpublish" : "Publish"}
  confirmIcon={published ? PowerOffIcon : RadioTowerIcon}
  pending={publish.isPending}
  disabled={id === null}
  onConfirm={() =>
    id !== null && publish.mutate({ id, data: { published: !published } })}
/>
