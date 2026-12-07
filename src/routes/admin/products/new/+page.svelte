<script lang="ts">
  import TriangleAlertIcon from "~icons/lucide/triangle-alert";
  import { goto } from "$app/navigation";
  import { createMutation, useQueryClient } from "@tanstack/svelte-query";
  import { Drafts } from "#lib/admin/drafts.svelte.ts";
  import {
    emptyDraftValues,
    hasDraftContent,
    newProductValues,
    productFormSchema,
    type ProductFormOutput,
    type ProductFormValues,
  } from "#lib/admin/products/product-form.ts";
  import { ZodForm } from "#lib/admin/products/zod-form.svelte.ts";
  import DraftSelector from "#lib/components/admin/draft-selector.svelte";
  import DraftStatus from "#lib/components/admin/draft-status.svelte";
  import PageLayout from "#lib/components/admin/page-layout.svelte";
  import ProductForm from "#lib/components/admin/products/product-form.svelte";
  import SaveBar from "#lib/components/admin/save-bar.svelte";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import { trpc } from "#lib/trpc.ts";

  const queryClient = useQueryClient();
  const form = new ZodForm(productFormSchema, newProductValues());
  // the legacy store's key, so drafts from the Next.js admin carry over
  const drafts = new Drafts<ProductFormValues>("gear-verse-product-drafts");
  const AUTO_SAVE_DELAY_MS = 1500;

  // a reset remounts the form, since the editors read their content once
  let formKey = $state(0);
  let lastSaved = $state<Date | null>(null);
  let saving = $state(false);
  let lastSnapshot = JSON.stringify(emptyDraftValues());
  let timer: ReturnType<typeof setTimeout> | undefined;

  function cancelAutoSave() {
    clearTimeout(timer);
    saving = false;
  }

  // like the legacy hook, the page opens empty and an earlier draft comes back from the drafts menu
  $effect(() => {
    const serialized = JSON.stringify(form.values);
    if (serialized === lastSnapshot) return;
    clearTimeout(timer);
    // nothing worth keeping yet, so nothing to save
    if (!hasDraftContent(form.values)) return void (saving = false);
    saving = true;
    timer = setTimeout(() => {
      const values = $state.snapshot(form.values) as ProductFormValues;
      drafts.save(values);
      lastSnapshot = JSON.stringify(values);
      lastSaved = new Date();
      saving = false;
    }, AUTO_SAVE_DELAY_MS);
    return () => clearTimeout(timer);
  });

  function resetTo(values: Partial<ProductFormValues>) {
    cancelAutoSave();
    // drafts saved before a field existed lack it, so it falls back to its empty value
    form.reset({ ...emptyDraftValues(), ...values });
    lastSnapshot = JSON.stringify(form.values);
    formKey++;
  }

  function createDraft() {
    resetTo({});
    drafts.create();
    lastSaved = null;
  }

  function selectDraft(id: string) {
    const draft = drafts.drafts.find((d) => d.id === id);
    if (!draft) return;
    drafts.select(id);
    resetTo(draft.data);
    lastSaved = new Date(draft.updatedAt);
  }

  function deleteDraft(id: string) {
    const wasActive = id === drafts.activeId;
    drafts.delete(id);
    if (!wasActive) return;
    resetTo({});
    lastSaved = null;
  }

  const createProduct = createMutation(() => ({
    mutationFn: (data: ProductFormOutput) =>
      trpc.admin.products.mutations.createDeep.mutate(data),
    onSuccess: () => {
      toast.success("Product created successfully");
      cancelAutoSave();
      if (drafts.activeId) drafts.delete(drafts.activeId);
      void queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
      void goto("/admin/products");
    },
    onError: (error) => toast.error(error.message),
  }));
</script>

<PageLayout
  title="Add Product"
  parent={{ title: "Products", href: "/admin/products" }}
  contentWidth="reading"
>
  {#snippet headerContent()}
    <DraftStatus {lastSaved} {saving} />
    <DraftSelector
      drafts={drafts.drafts}
      activeId={drafts.activeId}
      onSelect={selectDraft}
      onCreate={createDraft}
      onDelete={deleteDraft}
      onRename={(id, name) => drafts.rename(id, name)}
    />
  {/snippet}

  <div
    class="fixed inset-x-0 top-0 z-50 border-b bg-primary/80 px-2 py-2 sm:hidden"
  >
    <div class="flex items-center justify-center gap-2">
      <TriangleAlertIcon class="size-4 shrink-0 text-primary-foreground" />
      <p class="text-sm text-primary-foreground">
        This page works best on a larger screen.
      </p>
    </div>
  </div>

  {#key formKey}
    <ProductForm
      {form}
      onValid={(data) => {
        // Enter in a field submits again while the create is in flight, which would make the product twice
        if (!createProduct.isPending) createProduct.mutate(data);
      }}
    />
  {/key}

  <!-- a new product always has something to create, a restored draft included -->
  <SaveBar
    form="product-form"
    visible
    saving={createProduct.isPending}
    label="New product"
    saveLabel="Create product"
  />
</PageLayout>
