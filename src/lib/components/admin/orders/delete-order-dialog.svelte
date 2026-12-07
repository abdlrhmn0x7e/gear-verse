<script lang="ts">
  import Trash2Icon from "~icons/lucide/trash-2";
  import { createMutation, useQueryClient } from "@tanstack/svelte-query";
  import { refreshOrderViews } from "#lib/admin/list-queries.ts";
  import ConfirmDialog from "#lib/components/admin/confirm-dialog.svelte";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import { trpc } from "#lib/trpc.ts";

  /** Asks before deleting an order for good. `onDeleted` runs once the server has deleted it. */
  let {
    id,
    open = $bindable(false),
    onDeleted,
  }: { id: number; open?: boolean; onDeleted?: () => void } = $props();

  const queryClient = useQueryClient();

  const remove = createMutation(() => ({
    mutationFn: (input: { id: number }) =>
      trpc.admin.orders.mutations.delete.mutate(input),
    onSuccess: () => {
      open = false;
      onDeleted?.();
      void refreshOrderViews(queryClient);
    },
    onError: (error) =>
      toast.error(error.message || `Couldn't delete order #${id}. Try again.`),
  }));
</script>

<ConfirmDialog
  bind:open
  title="Are you absolutely sure?"
  description="This action cannot be undone. This will permanently delete the order and remove its data from our servers."
  confirmLabel="Delete order"
  confirmIcon={Trash2Icon}
  pending={remove.isPending}
  onConfirm={() => remove.mutate({ id })}
/>
