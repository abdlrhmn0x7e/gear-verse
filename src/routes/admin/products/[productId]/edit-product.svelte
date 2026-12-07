<script lang="ts">
  import { goto, invalidateAll } from "$app/navigation";
  import { createMutation, useQueryClient } from "@tanstack/svelte-query";
  import { untrack } from "svelte";
  import { arabicStatus } from "#lib/arabic.ts";
  import {
    editProductInput,
    productFormSchema,
    productFormValues,
    type ProductDetails,
    type ProductFormOutput,
  } from "#lib/admin/products/product-form.ts";
  import { ZodForm } from "#lib/admin/products/zod-form.svelte.ts";
  import ProductForm from "#lib/components/admin/products/product-form.svelte";
  import SaveBar from "#lib/components/admin/save-bar.svelte";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import { trpc, type RouterInput } from "#lib/trpc.ts";

  /** The edit form of one product, which saves only the fields that changed. */
  let { product }: { product: ProductDetails } = $props();

  const queryClient = useQueryClient();
  // the form opens on the product as loaded; a refresh after marking the Arabic reviewed keeps the edits
  const form = new ZodForm(
    productFormSchema,
    untrack(() => productFormValues(product)),
  );
  // discarding mounts a fresh form, since the editors, media, options and variants keep their own state
  let formKey = $state(0);

  const updateProduct = createMutation(() => ({
    mutationFn: (input: RouterInput["admin"]["products"]["mutations"]["editDeep"]) =>
      trpc.admin.products.mutations.editDeep.mutate(input),
    onSuccess: () => {
      toast.success("Product updated successfully");
      void queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
      void goto("/admin/products");
    },
    onError: () => toast.error("Failed to update product"),
  }));

  function save(parsed: ProductFormOutput) {
    // Enter in a field submits again while a save is in flight
    if (updateProduct.isPending) return;
    updateProduct.mutate(
      editProductInput(
        product.id,
        product.inventory?.id,
        form.defaults,
        $state.snapshot(form.values),
        parsed,
      ),
    );
  }
</script>

{#key formKey}
  <ProductForm
    {form}
    onValid={save}
    saved={{
      id: product.id,
      slug: product.slug,
      published: product.published,
      arabicStatus: arabicStatus(
        [product.summaryAr, product.descriptionAr],
        product.arReviewed,
      ),
      onArabicReviewed: () => void invalidateAll(),
    }}
  />
{/key}

<SaveBar
  form="product-form"
  visible={form.isDirty || updateProduct.isPending}
  saving={updateProduct.isPending}
  saveLabel="Save product"
  onDiscard={() => {
    form.reset(productFormValues(product));
    formKey++;
  }}
/>
