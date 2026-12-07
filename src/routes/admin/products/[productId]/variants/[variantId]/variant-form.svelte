<script lang="ts">
  import { goto } from "$app/navigation";
  import { createMutation } from "@tanstack/svelte-query";
  import { untrack } from "svelte";
  import { ZodForm } from "#lib/admin/products/zod-form.svelte.ts";
  import {
    MediaDialog,
    MediaStore,
    setMediaStore,
  } from "#lib/components/admin/media/index.ts";
  import SaveBar from "#lib/components/admin/save-bar.svelte";
  import ImageWithFallback from "#lib/components/image-with-fallback.svelte";
  import * as Card from "#lib/components/ui/card/index.ts";
  import * as Field from "#lib/components/ui/field/index.ts";
  import { Input, NumberInput } from "#lib/components/ui/input/index.ts";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import {
    updateProductVariantInputSchema,
    type UpdateProductVariantInput,
  } from "#lib/schemas/entities/product-variants.ts";
  import { trpc, type RouterOutput } from "#lib/trpc.ts";
  import { cn } from "#lib/utils/cn.ts";

  /** A variant's price, thumbnail, option values and stock; a save sends them all, as the legacy form did. */
  let {
    variant,
    class: className,
  }: {
    variant: RouterOutput["admin"]["productVariants"]["queries"]["findById"];
    class?: string;
  } = $props();

  type Values = Omit<UpdateProductVariantInput, "inventory"> & {
    inventory?: { id: number; quantity?: number };
  };

  const FORM_ID = "variant-form";
  const form = new ZodForm<Values, typeof updateProductVariantInputSchema>(
    updateProductVariantInputSchema,
    untrack(() => ({
      id: variant.id,
      inventory: variant.inventory ?? undefined,
      options: Object.entries(variant.options).map(([name, value]) => ({
        [name]: value,
      })),
      overridePrice: variant.overridePrice ?? 0,
      thumbnail: variant.thumbnail
        ? { mediaId: variant.thumbnail.id, url: variant.thumbnail.url }
        : undefined,
    })),
  );
  const values = $derived(form.values);
  // the dialog opens on the current thumbnail
  const store = setMediaStore(new MediaStore({ maxFiles: 1 }));
  let picking = $state(false);

  const updateVariant = createMutation(() => ({
    mutationFn: (input: UpdateProductVariantInput) =>
      trpc.admin.productVariants.mutations.update.mutate(input),
  }));

  // set at once, where the mutation's pending state lands a tick later
  let submitting = false;

  async function save(data: UpdateProductVariantInput) {
    submitting = true;
    const toastId = toast.loading("Updating variant...");
    try {
      await updateVariant.mutateAsync(data);
      toast.success("Variant updated", { id: toastId });
      form.reset(data as Values);
      void goto("/admin/inventory");
    } catch (error) {
      // the form keeps the edits so they can be saved again
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : "Couldn't update the variant. Try again.",
        { id: toastId },
      );
    } finally {
      submitting = false;
    }
  }
</script>

<form
  id={FORM_ID}
  novalidate
  onsubmit={(event) => {
    event.preventDefault();
    // Enter in a field submits too; one save at a time
    if (submitting) return;
    form.submit((data) => void save(data));
  }}
  class={cn("space-y-4", className)}
>
  <Card.Root>
    <Card.Header>
      <Card.Title>Variant Info</Card.Title>
    </Card.Header>
    <Card.Content class="space-y-4">
      <Field.Field data-invalid={!!form.error("overridePrice")}>
        <Field.Label for="overridePrice">Override Price</Field.Label>
        <NumberInput
          id="overridePrice"
          placeholder="Override Price"
          aria-invalid={!!form.error("overridePrice")}
          bind:value={
            () => values.overridePrice ?? null,
            (value) => (values.overridePrice = value ?? undefined)
          }
        />
        <Field.Error errors={[{ message: form.error("overridePrice") }]} />
      </Field.Field>

      <Field.Field data-invalid={!!form.error("thumbnail", true)}>
        <Field.Label>Thumbnail</Field.Label>
        <div>
          <MediaDialog
            bind:open={
              () => picking,
              (open) => {
                if (open) store.set(values.thumbnail ? [$state.snapshot(values.thumbnail)] : []);
                picking = open;
              }
            }
            onSelect={(media) => {
              if (media[0]) values.thumbnail = { mediaId: media[0].mediaId, url: media[0].url };
            }}
          >
            {#snippet trigger({ props })}
              <button
                {...props}
                type="button"
                aria-label="Change thumbnail"
                data-invalid={!!form.error("thumbnail", true)}
                class={cn(
                  "group cursor-pointer space-y-1 overflow-hidden rounded-md transition-opacity hover:opacity-80",
                  form.error("thumbnail", true) && "border-destructive",
                )}
              >
                <ImageWithFallback
                  src={values.thumbnail?.url}
                  alt="Thumbnail"
                  class="size-24 object-cover"
                  width={256}
                  height={256}
                />
                <p class="text-sm font-medium hover:underline">Change</p>
              </button>
            {/snippet}
          </MediaDialog>
        </div>
        <Field.Error errors={[{ message: form.error("thumbnail", true) }]} />
      </Field.Field>
    </Card.Content>
  </Card.Root>

  <Card.Root>
    <Card.Header>
      <Card.Title>Options</Card.Title>
    </Card.Header>
    <Card.Content class="space-y-4">
      {#each values.options ?? [] as option, index (index)}
        {@const key = Object.keys(option)[0]!}
        {@const path = `options.${index}.${key}.value`}
        <Field.Field data-invalid={!!form.error(path)}>
          <Field.Label for={path} class="capitalize">{key}</Field.Label>
          <Input
            id={path}
            placeholder="Option Value"
            aria-invalid={!!form.error(path)}
            bind:value={option[key]!.value}
          />
          <Field.Error errors={[{ message: form.error(path) }]} />
        </Field.Field>
      {/each}
    </Card.Content>
  </Card.Root>

  <Card.Root>
    <Card.Header>
      <Card.Title>Inventory</Card.Title>
    </Card.Header>
    <Card.Content class="space-y-4">
      <Field.Field data-invalid={!!form.error("inventory", true)}>
        <Field.Label for="inventory.quantity">Stock</Field.Label>
        <NumberInput
          id="inventory.quantity"
          placeholder="0"
          aria-invalid={!!form.error("inventory", true)}
          bind:value={
            () => values.inventory?.quantity,
            (quantity) =>
              (values.inventory = {
                ...values.inventory!,
                quantity: quantity ?? undefined,
              })
          }
        />
        <Field.Error errors={[{ message: form.error("inventory", true) }]} />
      </Field.Field>
    </Card.Content>
  </Card.Root>

  <SaveBar
    form={FORM_ID}
    visible={form.isDirty || updateVariant.isPending}
    saving={updateVariant.isPending}
    saveLabel="Save variant"
    onDiscard={() => form.reset(form.defaults)}
  />
</form>
