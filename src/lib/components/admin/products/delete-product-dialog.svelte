<script lang="ts">
  import Trash2Icon from "~icons/lucide/trash-2";
  import { createMutation, useQueryClient } from "@tanstack/svelte-query";
  import ConfirmDialog from "#lib/components/admin/confirm-dialog.svelte";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import { trpc } from "#lib/trpc.ts";

  /** Asks before deleting one product; `onDeleted` runs once it is gone. */
  let {
    id,
    open = $bindable(false),
    onDeleted,
  }: { id: number | null; open?: boolean; onDeleted?: () => void } = $props();

  const queryClient = useQueryClient();

  const remove = createMutation(() => ({
    mutationFn: (input: { id: number }) =>
      trpc.admin.products.mutations.delete.mutate(input),
    onSuccess: () => {
      open = false;
      onDeleted?.();
      void queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
    },
    onError: (error) =>
      toast.error(error.message || "Couldn't delete the product"),
  }));
</script>

<ConfirmDialog
  bind:open
  title="Are you absolutely sure?"
  description="This action cannot be undone. This will permanently delete the product and remove its data from our servers."
  confirmLabel="Delete product"
  confirmIcon={Trash2Icon}
  pending={remove.isPending}
  disabled={id === null}
  onConfirm={() => id !== null && remove.mutate({ id })}
/>
