<script lang="ts" module>
  import type { ArabicStatus } from "#lib/arabic.ts";

  /** The product as last saved, for the Arabic card; absent on a new product. */
  export type SavedProduct = {
    id: number;
    slug: string;
    published: boolean;
    arabicStatus: ArabicStatus;
    onArabicReviewed: () => void;
  };
</script>

<script lang="ts">
  import ArrowUpRightIcon from "~icons/lucide/arrow-up-right";
  import TriangleAlertIcon from "~icons/lucide/triangle-alert";
  import { PUBLIC_APP_URL } from "$app/env/public";
  import {
    conditionItems,
    fieldLabels,
    type ProductFormOutput,
    type ProductFormValues,
  } from "#lib/admin/products/product-form.ts";
  import type { ZodForm } from "#lib/admin/products/zod-form.svelte.ts";
  import ArabicStatusBadge from "#lib/components/admin/arabic-status-badge.svelte";
  import { Editor } from "#lib/components/admin/editor/index.ts";
  import AttributesCombobox from "#lib/components/admin/inputs/attributes-combobox.svelte";
  import BrandsCombobox from "#lib/components/admin/inputs/brands-combobox.svelte";
  import CategoriesCombobox from "#lib/components/admin/inputs/categories-combobox.svelte";
  import PriceInput from "#lib/components/admin/inputs/price-input.svelte";
  import MarkArabicReviewedButton from "#lib/components/admin/mark-arabic-reviewed-button.svelte";
  import { getDiscountPercentage } from "#lib/products/stock.ts";
  import { Badge } from "#lib/components/ui/badge/index.ts";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as Card from "#lib/components/ui/card/index.ts";
  import * as Field from "#lib/components/ui/field/index.ts";
  import { Input, NumberInput } from "#lib/components/ui/input/index.ts";
  import * as InputGroup from "#lib/components/ui/input-group/index.ts";
  import * as Select from "#lib/components/ui/select/index.ts";
  import { Switch } from "#lib/components/ui/switch/index.ts";
  import { Textarea } from "#lib/components/ui/textarea/index.ts";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import { BACKORDER_LEAD_DAYS } from "#lib/utils/cart-stock.ts";
  import { cn } from "#lib/utils/cn.ts";
  import { generateSlug } from "#lib/utils/slugs.ts";
  import type { z } from "zod";
  import ProductFeatureTags from "./product-feature-tags.svelte";
  import ProductMediaField from "./product-media-field.svelte";
  import ProductOptions from "./product-options.svelte";
  import ProductVariants from "./product-variants.svelte";

  /**
   * The product form of the new and edit pages, field for field as the legacy one. The page owns the `ZodForm`, so it
   * can show the save bar and keep drafts; this hands a valid submit's parsed values to `onValid`.
   */
  let {
    form,
    onValid,
    saved,
  }: {
    form: ZodForm<ProductFormValues, z.ZodType<ProductFormOutput, ProductFormValues>>;
    onValid: (data: ProductFormOutput) => void;
    saved?: SavedProduct;
  } = $props();

  const values = $derived(form.values);
  const host = new URL(PUBLIC_APP_URL).host;
  const price = $derived(Number(values.price));
  const strikeThroughPrice = $derived(Number(values.strikeThroughPrice));

  function invalid(fields: string[]) {
    const labels = new Set(
      fields.map((name) => fieldLabels[name as keyof ProductFormValues]),
    );
    // one id, so pressing save again updates the toast instead of stacking another
    toast.error("Fix these before saving", {
      id: "product-form-invalid",
      description: [...labels].join(", "),
    });
  }

  const setSeo = (
    key: "pageTitle" | "urlHandler" | "metaDescription" | "pageTitleAr" | "metaDescriptionAr",
    value: string,
  ) =>
    (form.values.seo = { ...form.values.seo, [key]: value });
</script>

<form
  id="product-form"
  novalidate
  onsubmit={(event) => {
    event.preventDefault();
    form.submit(onValid, invalid);
  }}
  class="mx-auto grid grid-cols-1 gap-6 lg:grid-cols-3"
>
  <div class="min-w-0 space-y-8 lg:col-span-2">
    <Card.Root>
      <Card.Content class="space-y-6">
        <Field.Field class="gap-2" data-invalid={!!form.error("title")}>
          <Field.Label for="product-title">Title</Field.Label>
          <Input
            id="product-title"
            placeholder="e.g. SIMGOT EW300 IEM"
            aria-invalid={!!form.error("title")}
            bind:value={values.title}
          />
          <Field.Error errors={[{ message: form.error("title") }]} />
        </Field.Field>

        <Field.Field class="gap-2" data-invalid={!!form.error("summary")}>
          <Field.Label for="product-summary">Summary</Field.Label>
          <Textarea
            id="product-summary"
            class="h-24"
            placeholder="One or two lines shoppers see under the title"
            aria-invalid={!!form.error("summary")}
            bind:value={values.summary}
          />
          <Field.Error errors={[{ message: form.error("summary") }]} />
        </Field.Field>

        <Field.Field class="gap-2" data-invalid={!!form.error("description", true)}>
          <Field.Label>Description</Field.Label>
          <Editor
            content={values.description}
            label="Description"
            onUpdate={(json) => (form.values.description = json)}
          />
          <Field.Error errors={[{ message: form.error("description", true) }]} />
        </Field.Field>

        <ProductMediaField
          bind:media={() => form.values.media, (media) => (form.values.media = media)}
          error={form.error("media", true)}
        />
      </Card.Content>
    </Card.Root>

    <Card.Root>
      <Card.Header>
        <div class="flex items-center gap-2">
          <Card.Title>Arabic</Card.Title>
          {#if saved}
            <ArabicStatusBadge status={saved.arabicStatus} />
          {:else}
            <Badge variant="outline">Optional</Badge>
          {/if}
        </div>
        <Card.Description>
          Shown on the Arabic site. Empty fields show the English instead.
        </Card.Description>
        {#if saved}
          <Card.Action class="flex flex-wrap justify-end gap-2">
            {#if saved.arabicStatus === "draft"}
              <MarkArabicReviewedButton
                target="products"
                id={saved.id}
                onReviewed={saved.onArabicReviewed}
              />
            {/if}
            <!-- drafts 404 on the store, so there is nothing to preview yet -->
            {#if saved.published}
              <Button
                variant="ghost"
                size="sm"
                href="/ar/products/{saved.slug}"
                target="_blank"
                rel="noopener"
              >
                Preview in Arabic
                <ArrowUpRightIcon data-icon="inline-end" />
              </Button>
            {/if}
          </Card.Action>
        {/if}
      </Card.Header>
      <Card.Content class="space-y-6">
        <Field.Field class="gap-2" data-invalid={!!form.error("summaryAr")}>
          <Field.Label for="product-summary-ar">Summary (Arabic)</Field.Label>
          <Textarea
            id="product-summary-ar"
            dir="rtl"
            lang="ar"
            class="h-24"
            aria-invalid={!!form.error("summaryAr")}
            bind:value={() => values.summaryAr ?? "", (v) => (values.summaryAr = v)}
          />
          <Field.Error errors={[{ message: form.error("summaryAr") }]} />
        </Field.Field>

        <Field.Field class="gap-2" data-invalid={!!form.error("descriptionAr", true)}>
          <Field.Label>Description (Arabic)</Field.Label>
          <Editor
            content={values.descriptionAr ?? {}}
            arabic
            label="Description (Arabic)"
            onUpdate={(json) => (form.values.descriptionAr = json)}
          />
          <Field.Error errors={[{ message: form.error("descriptionAr", true) }]} />
        </Field.Field>
      </Card.Content>
    </Card.Root>

    <ProductFeatureTags {form} />

    <Card.Root
      class={cn(
        "gap-0 overflow-hidden pb-0",
        form.error("options", true) && "border-destructive",
      )}
    >
      <Card.Header class="mb-4">
        <Card.Title>Variants</Card.Title>
        <Card.Description>
          {#if form.errors.options}
            <span class="flex items-center gap-2 text-sm text-destructive">
              <TriangleAlertIcon class="size-4" />
              {form.errors.options}
            </span>
          {/if}
        </Card.Description>
      </Card.Header>

      <Card.Content class="space-y-6 p-0">
        <div class="p-2">
          <ProductOptions {form} />
        </div>
        <ProductVariants {form} />
      </Card.Content>

      {#if values.variants?.length}
        <Card.Footer class="justify-center border-t bg-muted pb-4 [.border-t]:pt-4">
          <p class="text-sm text-muted-foreground">
            Total Inventory is {values.variants.reduce(
              (sum, variant) => sum + Number(variant.stock),
              0,
            )}
          </p>
        </Card.Footer>
      {/if}
    </Card.Root>
  </div>

  <div class="min-w-0 space-y-4">
    <Card.Root class="gap-3">
      <Card.Header>
        <Card.Title>Status</Card.Title>
      </Card.Header>
      <Card.Content class="space-y-4">
        <Field.Field class="gap-2">
          <div class="flex items-center justify-between gap-2">
            <Field.Label for="product-published">
              Make this product public immediately
            </Field.Label>
            <Switch id="product-published" bind:checked={values.published} />
          </div>
        </Field.Field>
        <Field.Field class="gap-2">
          <div class="flex items-center justify-between gap-2">
            <Field.Label for="product-backorder">Allow backorders</Field.Label>
            <Switch id="product-backorder" bind:checked={values.allowBackorder} />
          </div>
          <Field.Description>
            Keeps it on sale when out of stock. Shoppers are told it takes about
            {BACKORDER_LEAD_DAYS} days to source.
          </Field.Description>
        </Field.Field>
        <Field.Field class="gap-2">
          <div class="flex items-center justify-between gap-2">
            <Field.Label for="product-coming-soon">Coming soon</Field.Label>
            <Switch id="product-coming-soon" bind:checked={values.comingSoon} />
          </div>
          <Field.Description>
            For shipments already on their way to Egypt. Customers can reserve
            units as backorders without using on-hand stock. Turn this off when
            the shipment arrives to resume normal stock and backorder rules.
          </Field.Description>
        </Field.Field>
      </Card.Content>
    </Card.Root>

    <Card.Root>
      <Card.Header>
        <Card.Title>Pricing</Card.Title>
      </Card.Header>
      <Card.Content class="space-y-4">
        <Field.Field class="gap-2" data-invalid={!!form.error("price")}>
          <Field.Label for="product-price">Price</Field.Label>
          <PriceInput
            id="product-price"
            placeholder="0"
            aria-invalid={!!form.error("price")}
            bind:value={values.price}
          />
          <Field.Error errors={[{ message: form.error("price") }]} />
        </Field.Field>

        <Field.Field class="gap-2" data-invalid={!!form.error("strikeThroughPrice")}>
          <Field.Label for="product-strike-through-price">
            Strike Through Price (optional)
          </Field.Label>
          <PriceInput
            id="product-strike-through-price"
            placeholder="0"
            aria-invalid={!!form.error("strikeThroughPrice")}
            bind:value={
              () => values.strikeThroughPrice ?? "",
              (v) => (values.strikeThroughPrice = v)
            }
          />
          {#if strikeThroughPrice && price}
            <Field.Description>
              {strikeThroughPrice > price
                ? `Shows as ${getDiscountPercentage(price, strikeThroughPrice)}% off the price.`
                : "Set it above the price to show a discount."}
            </Field.Description>
          {/if}
          <Field.Error errors={[{ message: form.error("strikeThroughPrice") }]} />
        </Field.Field>

        <Field.Field class="gap-2" data-invalid={!!form.error("originalCost")}>
          <Field.Label for="product-original-cost">Original Cost</Field.Label>
          <PriceInput
            id="product-original-cost"
            placeholder="0"
            aria-invalid={!!form.error("originalCost")}
            bind:value={() => values.originalCost ?? 0, (v) => (values.originalCost = v)}
          />
          <Field.Error errors={[{ message: form.error("originalCost") }]} />
        </Field.Field>

        <!-- with variants, each variant carries its own stock -->
        {#if !values.variants?.length}
          <Field.Field class="gap-2" data-invalid={!!form.error("inventory", true)}>
            <Field.Label for="product-stock">Stock</Field.Label>
            <NumberInput
              id="product-stock"
              placeholder="0"
              aria-invalid={!!form.error("inventory", true)}
              bind:value={
                () => values.inventory?.quantity,
                (n) => (values.inventory = { ...values.inventory, quantity: n ?? undefined })
              }
            />
            <Field.Error errors={[{ message: form.error("inventory", true) }]} />
          </Field.Field>
        {/if}
      </Card.Content>
    </Card.Root>

    <Card.Root>
      <Card.Header>
        <Card.Title>Meta data</Card.Title>
      </Card.Header>
      <Card.Content class="space-y-4">
        <Field.Field class="gap-2" data-invalid={!!form.error("brandId")}>
          <Field.Label for="product-brand">Brand</Field.Label>
          <BrandsCombobox
            id="product-brand"
            aria-invalid={!!form.error("brandId")}
            bind:value={values.brandId}
          />
          <Field.Error errors={[{ message: form.error("brandId") }]} />
        </Field.Field>

        <Field.Field class="gap-2" data-invalid={!!form.error("categoryId")}>
          <Field.Label for="product-category">Category</Field.Label>
          <CategoriesCombobox
            id="product-category"
            aria-invalid={!!form.error("categoryId")}
            bind:value={values.categoryId}
          />
          <Field.Error errors={[{ message: form.error("categoryId") }]} />
        </Field.Field>

        <Field.Field class="gap-2" data-invalid={!!form.error("condition")}>
          <Field.Label for="product-condition">Condition</Field.Label>
          <Select.Root type="single" bind:value={values.condition}>
            <Select.Trigger id="product-condition" class="w-full">
              {conditionItems.find((item) => item.value === values.condition)?.label}
            </Select.Trigger>
            <Select.Content>
              {#each conditionItems as item (item.value)}
                <Select.Item value={item.value} label={item.label} />
              {/each}
            </Select.Content>
          </Select.Root>
          <Field.Error errors={[{ message: form.error("condition") }]} />
        </Field.Field>

        <Field.Field class="gap-2" data-invalid={!!form.error("attributeIds", true)}>
          <Field.Label>Attributes</Field.Label>
          <AttributesCombobox
            bind:value={() => values.attributeIds ?? [], (ids) => (values.attributeIds = ids)}
            categoryId={values.categoryId}
          />
          <Field.Error errors={[{ message: form.error("attributeIds", true) }]} />
        </Field.Field>
      </Card.Content>
    </Card.Root>

    <Card.Root>
      <Card.Header>
        <Card.Title>
          Search engine optimization
          <span class="text-sm text-muted-foreground">(optional)</span>
        </Card.Title>
      </Card.Header>
      <Card.Content class="space-y-4">
        <Field.Field class="gap-2" data-invalid={!!form.error("seo.pageTitle")}>
          <Field.Label for="product-page-title">Page title</Field.Label>
          <Input
            id="product-page-title"
            placeholder={values.title || "Product title"}
            aria-invalid={!!form.error("seo.pageTitle")}
            bind:value={() => values.seo?.pageTitle ?? "", (v) => setSeo("pageTitle", v)}
          />
          <Field.Error errors={[{ message: form.error("seo.pageTitle") }]} />
        </Field.Field>

        <Field.Field class="gap-2" data-invalid={!!form.error("seo.pageTitleAr")}>
          <Field.Label for="product-page-title-ar">Page title (Arabic)</Field.Label>
          <Input
            id="product-page-title-ar"
            dir="rtl"
            lang="ar"
            aria-invalid={!!form.error("seo.pageTitleAr")}
            bind:value={() => values.seo?.pageTitleAr ?? "", (v) => setSeo("pageTitleAr", v)}
          />
          <Field.Description>
            Leave it empty to use the store's automatic Arabic title.
          </Field.Description>
          <Field.Error errors={[{ message: form.error("seo.pageTitleAr") }]} />
        </Field.Field>

        <Field.Field class="gap-2" data-invalid={!!form.error("seo.urlHandler")}>
          <Field.Label for="product-url-handler">URL handler</Field.Label>
          <InputGroup.Root>
            <InputGroup.Addon>
              <InputGroup.Text class="truncate">{host}/products/</InputGroup.Text>
            </InputGroup.Addon>
            <!-- an empty handler keeps a saved slug, and a new product gets one from its title -->
            <InputGroup.Input
              id="product-url-handler"
              placeholder={saved?.slug ?? (generateSlug(values.title ?? "") || "product-url")}
              class="pl-0.5"
              aria-invalid={!!form.error("seo.urlHandler")}
              bind:value={() => values.seo?.urlHandler ?? "", (v) => setSeo("urlHandler", v)}
            />
          </InputGroup.Root>
          <Field.Description>
            The end of the product's address. Use lowercase letters, numbers and
            hyphens, unique to this product.
          </Field.Description>
          <Field.Error errors={[{ message: form.error("seo.urlHandler") }]} />
        </Field.Field>

        <Field.Field class="gap-2" data-invalid={!!form.error("seo.metaDescription")}>
          <Field.Label for="product-meta-description">Meta description</Field.Label>
          <Textarea
            id="product-meta-description"
            class="h-24"
            aria-invalid={!!form.error("seo.metaDescription")}
            bind:value={
              () => values.seo?.metaDescription ?? "",
              (v) => setSeo("metaDescription", v)
            }
          />
          <Field.Error errors={[{ message: form.error("seo.metaDescription") }]} />
        </Field.Field>

        <Field.Field class="gap-2" data-invalid={!!form.error("seo.metaDescriptionAr")}>
          <Field.Label for="product-meta-description-ar">Meta description (Arabic)</Field.Label>
          <Textarea
            id="product-meta-description-ar"
            dir="rtl"
            lang="ar"
            class="h-24"
            aria-invalid={!!form.error("seo.metaDescriptionAr")}
            bind:value={
              () => values.seo?.metaDescriptionAr ?? "",
              (v) => setSeo("metaDescriptionAr", v)
            }
          />
          <Field.Error errors={[{ message: form.error("seo.metaDescriptionAr") }]} />
        </Field.Field>
      </Card.Content>
    </Card.Root>
  </div>
</form>
