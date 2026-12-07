<script lang="ts">
  import Trash2Icon from "~icons/lucide/trash-2";
  import { createMutation, useQueryClient } from "@tanstack/svelte-query";
  import ConfirmDialog from "#lib/components/admin/confirm-dialog.svelte";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import { trpc } from "#lib/trpc.ts";
  import type { BrandRow } from "./brands.ts";

  let {
    brand,
    open = $bindable(false),
  }: { brand: BrandRow | null; open?: boolean } = $props();

  const queryClient = useQueryClient();

  const remove = createMutation(() => ({
    mutationFn: (brandId: number) =>
      trpc.admin.brands.mutations.delete.mutate({ brandId }),
    onSuccess: () => {
      toast.success("Brand deleted successfully");
      void queryClient.invalidateQueries({ queryKey: ["admin", "brands"] });
      open = false;
    },
    onError: (error) =>
      toast.error(error.message || "Couldn't delete the brand"),
  }));
</script>

<ConfirmDialog
  bind:open
  title="Delete {brand?.name}?"
  description="This will permanently delete the brand. This action cannot be undone."
  confirmLabel="Delete brand"
  confirmIcon={Trash2Icon}
  pending={remove.isPending}
  disabled={!brand || brand.productCount > 0}
  onConfirm={() => brand && remove.mutate(brand.id)}
/>
