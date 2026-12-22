import type { JSONContent } from "@tiptap/core";
import { relations } from "drizzle-orm";
import type { FeatureTag } from "#lib/schemas/entities/product.ts";
import {
  bigint,
  boolean,
  index,
  jsonb,
  pgTable,
  uniqueIndex,
  text,
  timestamp,
  integer,
  pgEnum,
} from "drizzle-orm/pg-core";
import { brands } from "./brands";
import { categories } from "./categories";
import { media } from "./media";
import { productsMedia } from "./products-media";
import { seo } from "./seo";
import { inventoryItems } from "./inventory";
import { orderItems } from "./orders";
import { productAttributeValues } from "./attributes";

// the schema.org itemCondition each maps to; Google rejects used items listed as new
export const productConditionEnum = pgEnum("product_condition", [
  "NEW",
  "USED",
  "REFURBISHED",
]);

export const products = pgTable(
  "products",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),

    title: text("title").notNull(),
    price: integer("price").notNull(),
    strikeThroughPrice: integer("strike_through_price"),
    profit: integer("profit"),
    margin: integer("margin"),
    summary: text("summary").notNull(),
    description: jsonb("description").$type<JSONContent>().notNull(),
    // Arabic twins; null shows the English on the Arabic site
    summaryAr: text("summary_ar"),
    descriptionAr: jsonb("description_ar").$type<JSONContent>(),
    // a person checked the Arabic against the current English
    arReviewed: boolean("ar_reviewed").notNull().default(false),
    published: boolean("published").notNull().default(false),
    archived: boolean("archived").notNull().default(false),
    // null when not pinned; pinned products lead the home page's top row, lowest first
    pinnedPosition: integer("pinned_position"),
    // store order below the pinned products, lowest first; null follows ranked products, newest first
    position: integer("position"),
    slug: text("slug").notNull(),
    condition: productConditionEnum("condition").notNull().default("NEW"),
    // stays on sale while out of stock; the missing units are sourced per order
    allowBackorder: boolean("allow_backorder").notNull().default(false),
    // short labels on the product's card, in the admin's order
    featureTags: jsonb("feature_tags")
      .$type<FeatureTag[]>()
      .notNull()
      .default([]),
    // In transit to Egypt. Reservations go on backorder regardless of local stock.
    comingSoon: boolean("coming_soon").notNull().default(false),

    thumbnailMediaId: bigint("thumbnail_media_id", {
      mode: "number",
    })
      .references(() => media.id, { onDelete: "set null" })
      .notNull(),
    categoryId: bigint("category_id", { mode: "number" })
      .notNull()
      .references(() => categories.id),
    brandId: bigint("brand_id", { mode: "number" })
      .references(() => brands.id)
      .notNull(),

    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at")
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("products_title_idx").on(table.title),
    index("products_brand_id_idx").on(table.brandId),
    index("products_category_id_idx").on(table.categoryId),
    uniqueIndex("products_slug_idx").on(table.slug),
    uniqueIndex("products_pinned_position_idx").on(table.pinnedPosition),
    uniqueIndex("products_position_idx").on(table.position),
  ],
);
export const productRelations = relations(products, ({ one, many }) => ({
  thumbnail: one(media, {
    fields: [products.thumbnailMediaId],
    references: [media.id],
    relationName: "products_thumbnail",
  }),
  category: one(categories, {
    fields: [products.categoryId],
    references: [categories.id],
  }),
  brand: one(brands, {
    fields: [products.brandId],
    references: [brands.id],
  }),
  seo: one(seo, {
    fields: [products.id],
    references: [seo.productId],
  }),
  media: many(productsMedia, {
    relationName: "products_media",
  }),
  attributeValues: many(productAttributeValues),
  inventory: many(inventoryItems),
  options: many(productOptions),
  variants: many(productVariants),
  orderItems: many(orderItems),
}));

export const productOptions = pgTable(
  "product_options",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    productId: bigint("product_id", { mode: "number" })
      .references(() => products.id, { onDelete: "cascade" })
      .notNull(),

    name: text("name").notNull(),
    order: integer("order").notNull().default(0),

    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at")
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex("product_options_product_id_name_idx").on(
      table.productId,
      table.name,
    ),
  ],
);
export const productOptionsRelations = relations(
  productOptions,
  ({ one, many }) => ({
    product: one(products, {
      fields: [productOptions.productId],
      references: [products.id],
    }),
    values: many(productOptionValues),
  }),
);

export const productOptionValues = pgTable(
  "product_option_values",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    productOptionId: bigint("product_option_id", { mode: "number" })
      .references(() => productOptions.id, { onDelete: "cascade" })
      .notNull(),

    value: text("value").notNull(),
    order: integer("order").notNull().default(0),

    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at")
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex("product_option_values_product_option_id_value_idx").on(
      table.productOptionId,
      table.value,
    ),
  ],
);
export const productOptionValuesRelations = relations(
  productOptionValues,
  ({ one, many }) => ({
    option: one(productOptions, {
      fields: [productOptionValues.productOptionId],
      references: [productOptions.id],
    }),
    variants: many(productOptionValuesVariants),
  }),
);

export const productVariants = pgTable("product_variants", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),

  overridePrice: integer("override_price"),
  archived: boolean("archived").notNull().default(false),

  productId: bigint("product_id", { mode: "number" })
    .references(() => products.id, { onDelete: "cascade" })
    .notNull(),
  thumbnailMediaId: bigint("thumbnail_media_id", { mode: "number" })
    .references(() => media.id, { onDelete: "set null" })
    .notNull(),

  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});
export const productVariantsRelations = relations(
  productVariants,
  ({ one, many }) => ({
    product: one(products, {
      fields: [productVariants.productId],
      references: [products.id],
    }),
    thumbnail: one(media, {
      fields: [productVariants.thumbnailMediaId],
      references: [media.id],
    }),
    optionValues: many(productOptionValuesVariants),
    stock: one(inventoryItems),
  }),
);

export const productOptionValuesVariants = pgTable(
  "product_option_values_variants",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    productOptionValueId: bigint("product_option_value_id", { mode: "number" })
      .references(() => productOptionValues.id)
      .notNull(),
    productVariantId: bigint("product_variant_id", { mode: "number" })
      .references(() => productVariants.id, { onDelete: "cascade" })
      .notNull(),

    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at")
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex(
      "product_option_values_variants_product_option_value_id_product_variant_id_idx",
    ).on(table.productVariantId, table.productOptionValueId),
  ],
);
export const productOptionValuesVariantsRelations = relations(
  productOptionValuesVariants,
  ({ one }) => ({
    optionValue: one(productOptionValues, {
      fields: [productOptionValuesVariants.productOptionValueId],
      references: [productOptionValues.id],
    }),
    variant: one(productVariants, {
      fields: [productOptionValuesVariants.productVariantId],
      references: [productVariants.id],
    }),
  }),
);
