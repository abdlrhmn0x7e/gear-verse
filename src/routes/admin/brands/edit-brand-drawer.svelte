<script lang="ts">
  import PencilIcon from "~icons/lucide/pencil";
  import TargetIcon from "~icons/lucide/target";
  import { createMutation, useQueryClient } from "@tanstack/svelte-query";
  import FormDrawer from "#lib/components/admin/form-drawer.svelte";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import type { CreateBrandInput } from "#lib/schemas/entities/brand.ts";
  import { trpc } from "#lib/trpc.ts";
  import BrandForm from "./brand-form.svelte";
  import type { BrandRow } from "./brands.ts";

  let {
    brand,
    open = $bindable(false),
  }: { brand: BrandRow | null; open?: boolean } = $props();

  const queryClient = useQueryClient();
  const formId = $props.id();

  const update = createMutation(() => ({
    mutationFn: (values: CreateBrandInput & { id: number }) =>
      trpc.admin.brands.mutations.update.mutate(values),
    onSuccess: () => {
      toast.success("Brand updated successfully");
      void queryClient.invalidateQueries({ queryKey: ["admin", "brands"] });
      open = false;
    },
    onError: (error) =>
      toast.error(error.message || "Couldn't update the brand"),
  }));
</script>

<FormDrawer
  bind:open
  icon={TargetIcon}
  title="Edit brand"
  description="Update the brand name or logo."
  {formId}
  submitLabel="Save brand"
  submitIcon={PencilIcon}
  submitting={update.isPending}
>
  {#if brand}
    <!-- a fresh form per brand, so one brand's edits never show on the next -->
    {#key brand.id}
      <BrandForm
        {formId}
        {brand}
        onSubmit={(values) => update.mutate({ id: brand.id, ...values })}
      />
    {/key}
  {/if}
</FormDrawer>
