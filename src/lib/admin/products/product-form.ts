/**
 * The product form's values, schema and the rules the legacy React form ran between them: the defaults an edit opens
 * on, the variant matrix built from the options, and the request each save sends. Kept free of Svelte, so a script can
 * replay a save and compare it with the legacy one.
 */
import z from "zod";
import {
  createProductInputSchema,
  createProductMediaInputSchema,
  createProductOptionInputSchema,
  type UpdateProductInput,
} from "#lib/schemas/entities/product.ts";
import type { RouterOutput } from "#lib/trpc.ts";
import { cartesianProduct } from "#lib/utils/cartesian-product.ts";
import { getDirtyFields } from "#lib/utils/get-dirty-fields.ts";
import { formDirtyFields } from "./dirty.ts";

export const productFormSchema = createProductInputSchema
  .omit({ media: true })
  .extend({
    // the form always holds the list
    featureTags: createProductInputSchema.shape.featureTags.unwrap(),
    media: z
      .array(createProductMediaInputSchema.extend({ url: z.url() }))
      .min(1, "At least one media is required"),
    options: z.array(
      createProductOptionInputSchema.extend({ id: z.number().positive() }),
    ),
  });

/** A price field: the number it opened on, or the input's text once typed in, as the legacy form held it. */
export type PriceValue = number | string | null | undefined;

type Output = z.output<typeof productFormSchema>;
type OutputVariant = NonNullable<Output["variants"]>[number];

export type ProductVariantValues = Omit<
  OutputVariant,
  "overridePrice" | "stock" | "id"
> & { id?: number; overridePrice?: PriceValue; stock: number };

/** What the form holds; the schema coerces the price fields. */
export type ProductFormValues = Omit<
  Output,
  | "price"
  | "strikeThroughPrice"
  | "originalCost"
  | "variants"
  | "inventory"
  | "summaryAr"
> & {
  summaryAr?: string | null;
  price: PriceValue;
  strikeThroughPrice?: PriceValue;
  originalCost?: PriceValue;
  variants?: ProductVariantValues[];
  inventory?: { id?: number; quantity?: number };
};
/** What a valid form parses to, and what a save sends. */
export type ProductFormOutput = Output;
export type ProductOptionValues = ProductFormValues["options"][number];

export type ProductDetails =
  RouterOutput["admin"]["products"]["queries"]["findById"];

/** A new product's form, as the legacy form opened it. */
export const newProductValues = (): ProductFormValues => ({
  title: "",
  summary: "",
  description: {},
  summaryAr: "",
  descriptionAr: null,
  published: false,
  condition: "NEW",
  allowBackorder: false,
  featureTags: [],
  comingSoon: false,
  price: 0,
  categoryId: 0,
  brandId: 0,
  attributeIds: [],
  media: [],
  options: [],
  inventory: { quantity: 0 },
});

/** What a draft falls back to for fields it lacks: the legacy hook's empty values. */
export const emptyDraftValues = (): ProductFormValues => ({
  title: "",
  summary: "",
  description: {},
  published: false,
  condition: "NEW",
  allowBackorder: false,
  featureTags: [],
  comingSoon: false,
  price: 0,
  categoryId: 0,
  brandId: 0,
  attributeIds: [],
  media: [],
  options: [],
  originalCost: 0,
});

/** Whether a draft is worth keeping: the legacy hook saved nothing until one of these had content. */
export function hasDraftContent(values: Partial<ProductFormValues>) {
  return (
    Boolean(values.title?.trim()) ||
    Boolean(values.summary?.trim()) ||
    (values.media?.length ?? 0) > 0 ||
    (values.options?.length ?? 0) > 0 ||
    (values.featureTags?.length ?? 0) > 0
  );
}

/** The stored product as the edit form opens on it, field for field as the legacy edit page built it. */
export function productFormValues(product: ProductDetails): ProductFormValues {
  return {
    title: product.title,
    summary: product.summary,
    description: product.description,
    summaryAr: product.summaryAr ?? "",
    descriptionAr: product.descriptionAr,

    published: product.published,
    condition: product.condition,
    allowBackorder: product.allowBackorder,
    featureTags: product.featureTags,
    comingSoon: product.comingSoon,

    price: product.price,
    strikeThroughPrice: product.strikeThroughPrice ?? 0,
    originalCost:
      product.profit && product.price
        ? product.price - product.profit
        : undefined,

    categoryId: product.categoryId,
    brandId: product.brandId,

    seo: {
      pageTitle: product.seo?.pageTitle ?? "",
      urlHandler: product.seo?.urlHandler ?? "",
      metaDescription: product.seo?.metaDescription ?? "",
      pageTitleAr: product.seo?.pageTitleAr ?? "",
      metaDescriptionAr: product.seo?.metaDescriptionAr ?? "",
    },

    inventory: {
      id: product.inventory?.id ?? undefined,
      quantity: product.inventory?.quantity ?? 0,
    },

    media: [product.thumbnail, ...product.media] as ProductFormValues["media"],
    attributeIds: product.attributeIds ?? [],
    options: product.options ?? [],
    variants: product.variants as ProductFormValues["variants"],
  };
}

export const conditionItems = [
  { value: "NEW", label: "New" },
  { value: "USED", label: "Used" },
  { value: "REFURBISHED", label: "Refurbished" },
] as const;

/** What each field is called on the page, to tell the admin where to look. */
export const fieldLabels: Record<keyof ProductFormValues, string> = {
  title: "Title",
  summary: "Summary",
  description: "Description",
  summaryAr: "Summary (Arabic)",
  descriptionAr: "Description (Arabic)",
  media: "Media",
  inventory: "Stock",
  options: "Variants",
  variants: "Variants",
  published: "Status",
  condition: "Condition",
  allowBackorder: "Allow backorders",
  featureTags: "Feature tags",
  comingSoon: "Coming soon",
  price: "Price",
  strikeThroughPrice: "Strike through price",
  originalCost: "Original cost",
  brandId: "Brand",
  categoryId: "Category",
  attributeIds: "Attributes",
  seo: "Search engine optimization",
};

const variantKey = (variant: Pick<ProductVariantValues, "optionValues">) =>
  Object.values(variant.optionValues)
    .map((value) => value.id)
    .sort()
    .join("::");

/** The row id of a variant in the table: its option value ids. */
export const variantRowId = (variant: ProductVariantValues, index: number) =>
  variantKey(variant) || String(index);

/**
 * Every combination of the options' values, keeping the id, thumbnail, stock and price of a combination that already
 * existed. No options, or a first option whose first value is still empty, gives no variants. Ported as is from the
 * legacy `Variants` effect, which ran this half a second after the options last changed.
 */
export function buildVariants(
  options: ProductOptionValues[],
  previous: ProductVariantValues[] | undefined,
): ProductVariantValues[] {
  if (options.length === 0 || options[0]?.values[0]?.value === "") return [];

  const valuesById = new Map(
    options.flatMap((option) =>
      option.values.map(
        (value) => [value.id, { ...value, optionName: option.name }] as const,
      ),
    ),
  );
  const combinations = cartesianProduct(
    options.map((option) => option.values.map((value) => value.id)),
  ) as (number[] | number)[];
  const previousByKey = new Map(
    previous?.map((variant) => [variantKey(variant), variant] as const),
  );

  return combinations.map((combination) => {
    const ids = Array.isArray(combination) ? combination : [combination];
    const optionValues = Object.fromEntries(
      ids.map((id) => {
        const value = valuesById.get(id)!;
        return [value.optionName, { id, value: value.value }];
      }),
    );
    const existing = previousByKey.get(variantKey({ optionValues }));
    return {
      id: existing?.id ?? undefined,
      optionValues,
      thumbnail: existing?.thumbnail ?? { id: 0, url: "" },
      stock: existing?.stock ?? 0,
      overridePrice: existing?.overridePrice,
    };
  });
}

/**
 * The `editDeep` input for a save: only the fields that differ from what the form opened on, as the legacy form sent
 * them (react-hook-form's dirty fields over the parsed values). A changed stock always carries the product's stock row id.
 */
export function editProductInput(
  productId: number,
  inventoryId: number | null | undefined,
  defaults: ProductFormValues,
  values: ProductFormValues,
  parsed: ProductFormOutput,
): { id: number; data: UpdateProductInput } {
  const data = getDirtyFields(
    parsed,
    formDirtyFields(defaults, values),
  ) as Partial<ProductFormOutput>;
  return {
    id: productId,
    data: {
      ...data,
      inventory: data.inventory
        ? { id: inventoryId ?? undefined, quantity: data.inventory.quantity ?? 0 }
        : undefined,
    },
  };
}
