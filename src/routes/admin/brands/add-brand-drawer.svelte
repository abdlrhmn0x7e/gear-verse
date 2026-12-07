<script lang="ts">
  import PlusIcon from "~icons/lucide/plus";
  import TargetIcon from "~icons/lucide/target";
  import { createMutation, useQueryClient } from "@tanstack/svelte-query";
  import FormDrawer from "#lib/components/admin/form-drawer.svelte";
  import { buttonVariants } from "#lib/components/ui/button/index.ts";
  import * as Drawer from "#lib/components/ui/drawer/index.ts";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import type { CreateBrandInput } from "#lib/schemas/entities/brand.ts";
  import { trpc } from "#lib/trpc.ts";
  import BrandForm from "./brand-form.svelte";

  /** `ghost` inside a combobox footer, where the trigger is one more row of the list. */
  let { variant = "default" }: { variant?: "default" | "ghost" } = $props();

  const queryClient = useQueryClient();
  const formId = $props.id();
  let open = $state(false);

  const create = createMutation(() => ({
    mutationFn: (values: CreateBrandInput) =>
      trpc.admin.brands.mutations.create.mutate(values),
    onSuccess: () => {
      toast.success("Brand created successfully");
      void queryClient.invalidateQueries({ queryKey: ["admin", "brands"] });
      open = false;
    },
    onError: (error) =>
      toast.error(error.message || "Couldn't create the brand"),
  }));
</script>

<FormDrawer
  bind:open
  icon={TargetIcon}
  title="Add Brand"
  description="Add a new brand to your store."
  {formId}
  submitLabel="Create Brand"
  submitIcon={PlusIcon}
  submitting={create.isPending}
>
  {#snippet trigger()}
    <Drawer.Trigger class={buttonVariants({ variant })}>
      <PlusIcon data-icon="inline-start" />
      Add Brand
    </Drawer.Trigger>
  {/snippet}
  <BrandForm {formId} onSubmit={(values) => create.mutate(values)} />
</FormDrawer>
