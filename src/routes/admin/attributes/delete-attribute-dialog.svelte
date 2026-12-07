<script lang="ts">
  import Trash2Icon from "~icons/lucide/trash-2";
  import { createMutation, useQueryClient } from "@tanstack/svelte-query";
  import ConfirmDialog from "#lib/components/admin/confirm-dialog.svelte";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import { trpc } from "#lib/trpc.ts";
  import {
    attributeNodeId,
    attributesKey,
    type Attribute,
  } from "./attributes.ts";

  let {
    attribute,
    open = $bindable(false),
    onDeleted,
  }: {
    attribute: Attribute | null;
    open?: boolean;
    /** Takes the attribute's node and its lines off the canvas. */
    onDeleted: (nodeId: string) => void;
  } = $props();

  const queryClient = useQueryClient();

  const remove = createMutation(() => ({
    mutationFn: (id: number) =>
      trpc.admin.attributes.mutations.delete.mutate({ id }),
    onSuccess: (_data, id) => {
      void queryClient.invalidateQueries({ queryKey: attributesKey });
      // deleteElements skips nodes that aren't deletable, and the server
      // already dropped the attribute's connections along with it
      onDeleted(attributeNodeId(id));
      open = false;
    },
    onError: (error) =>
      toast.error(error.message || "Couldn't delete the attribute"),
  }));
</script>

<ConfirmDialog
  bind:open
  title="Are you absolutely sure?"
  description="This action cannot be undone. This will permanently delete the attribute and remove its data from our servers."
  confirmLabel="Delete attribute"
  confirmIcon={Trash2Icon}
  pending={remove.isPending}
  onConfirm={() => attribute && remove.mutate(attribute.id)}
/>
