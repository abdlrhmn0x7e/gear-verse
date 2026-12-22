import type { JSONContent } from "@tiptap/core";
import z from "zod";
import { hasContent } from "#lib/arabic.ts";
import { inventoryItemSchema } from "./inventory-item";

export const MAX_FEATURE_TAGS = 5;
export const FEATURE_TAG_MAX_LENGTH = 40;
const featureTagLabel = z
  .string()
  .trim()
  .max(
    FEATURE_TAG_MAX_LENGTH,
    `Keep it to ${FEATURE_TAG_MAX_LENGTH} characters or fewer`,
  );

/** A short label on the product's card, such as "USB-C DAC Included"; an empty Arabic one shows the English. */
export const featureTagSchema = z.object({
  en: featureTagLabel.min(1, "English label is required"),
  ar: featureTagLabel,
});
export type FeatureTag = z.infer<typeof featureTagSchema>;

export const productEntitySchema = z.object({
  id: z.number("ID must be a number").positive("ID must be positive"),

  title: z.string("Title is required").min(1, "Title is too short"),
  price: z.coerce
    .number<number>("Price is required")
    .min(1, "Price is required"),
  strikeThroughPrice: z.coerce
    .number<number>("Strike Through Price Must be a Number")
    .optional(),
  slug: z.string("Slug is required").min(1, "Slug is too short"),
  summary: z.string("Summary is required").min(1, "Summary is too short"),
  description: z.custom<JSONContent>(),
  // optional; an emptied field saves null, so the Arabic site shows the English
  summaryAr: z
    .string()
    .trim()
    .transform((val) => val || null)
    .nullish(),
  descriptionAr: z
    .custom<JSONContent>()
    .nullish()
    .transform((doc) => doc && (hasContent(doc) ? doc : null))
    .optional(),
  published: z.boolean("Published is required"),
  condition: z.enum(["NEW", "USED", "REFURBISHED"], "Condition is required"),
  allowBackorder: z.boolean("Allow backorders is required"),
  // optional rather than defaulted, or an update that leaves it out would clear the stored tags
  featureTags: z
    .array(featureTagSchema)
    .max(MAX_FEATURE_TAGS, `Use ${MAX_FEATURE_TAGS} feature tags or fewer`)
    .optional(),
  // left out, a new product gets the column's default and an edit keeps what is stored
  comingSoon: z.boolean().optional(),

  categoryId: z
    .number("Category Id Must be a Number")
    .positive("Please select a category"),
  brandId: z
    .number("Brand Id Must be a Number")
    .positive("Please select a brand"),

  createdAt: z.coerce.date<Date>("Created at must be a date"),
  updatedAt: z.coerce.date<Date>("Updated at must be a date"),
});
export type Product = z.infer<typeof productEntitySchema>;

export const productMediaEntitySchema = z.object({
  id: z.number("ID must be a number").positive("ID must be positive"),
  productId: z
    .number("Product ID is required")
    .positive("Product ID must be positive"),
  mediaId: z
    .number("Media ID is required")
    .positive("Media ID must be positive"),
  order: z.number("Order is required").positive("Order must be positive"),
});
export type ProductMedia = z.infer<typeof productMediaEntitySchema>;

export const createProductMediaInputSchema = productMediaEntitySchema.omit({
  id: true,
  productId: true,
  order: true, // whatever the order the array is in, that's the order
});
export type CreateProductMediaInput = z.infer<
  typeof createProductMediaInputSchema
>;

export const createProductVariantInputSchema = z.object({
  id: z.number().positive().optional(),
  thumbnail: z.object({
    id: z.number().positive(),
    url: z.string("Thumbnail URL must be a string"),
  }),
  optionValues: z.record(
    z.string(),
    z.object({
      id: z.number().positive(),
      value: z.string("Value must be a string"),
    }),
  ),

  overridePrice: z.coerce
    .number<number>("Price is required")
    .nonnegative("Price must be nonnegative")
    .nullish(),
  stock: z.coerce
    .number<number>("Stock is required")
    .nonnegative("Stock must be a non-negative number"),
});
export type CreateProductVariantInput = z.infer<
  typeof createProductVariantInputSchema
>;

export const createProductOptionInputSchema = z.object({
  name: z.string("name must be a string").min(1, "Name is too short"),
  values: z.array(
    z.object({
      id: z.number().positive(),
      value: z.string("value must be a string").min(1, "Value is too short"),
    }),
  ),
});
export type CreateProductOptionInput = z.infer<
  typeof createProductOptionInputSchema
>;

export const createProductInputSchema = productEntitySchema
  .omit({
    id: true,
    slug: true,
    createdAt: true,
    updatedAt: true,
  })
  .extend({
    originalCost: z.coerce
      .number<number>("Original cost is required")
      .nonnegative("Original cost must be nonnegative"),
    seo: z
      .object({
        pageTitle: z.string("Page title is required"),
        urlHandler: z
          .string("URL handle is required")
          .regex(
            /^$|^[a-z0-9-]+$/,
            "URL handle must be empty or lowercase and contain only letters, numbers, and hyphens",
          ),
        metaDescription: z.string("Meta description is required"),
        pageTitleAr: z.string("Arabic page title is required"),
        metaDescriptionAr: z.string("Arabic meta description is required"),
      })
      .partial()
      .optional(),
    attributeIds: z.array(z.number().nonnegative()).optional(),
    media: z
      .array(createProductMediaInputSchema)
      .min(1, "At least one media is required"),
    options: z.array(createProductOptionInputSchema).optional(),
    variants: z.array(createProductVariantInputSchema).optional(),
    inventory: inventoryItemSchema
      .omit({
        productId: true,
        productVariantId: true,
        createdAt: true,
        updatedAt: true,
      })
      // a new product's stock row doesn't exist yet
      .partial({ id: true })
      .optional(),
  });
export type CreateProductInput = z.infer<typeof createProductInputSchema>;

export const updateProductInputSchema = createProductInputSchema.partial();
export type UpdateProductInput = z.infer<typeof updateProductInputSchema>;
