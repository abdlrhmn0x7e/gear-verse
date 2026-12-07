import { createTRPCRouter } from "#server/api/init.ts";
import { productsRouter } from "./products";
import { brandsRouter } from "./brands";
import { categoriesRouter } from "./categories";
import { mediaRouter } from "./media";
import { s3Router } from "./s3";
import { adminOrdersRouter } from "./orders";
import { inventoryItemsRouter } from "./inventory-items";
import { productVariantsRouter } from "./product-variants";
import { usersRouter } from "./users";
import { addressesRouter } from "./addresses";
import { attributesRouter } from "./attributes";
import { attributeValuesRouter } from "./attribute-values";
import { reviewsRouter } from "./reviews";
import { dashboardRouter } from "./dashboard";
import { settingsRouter } from "./settings";

export const adminRouter = createTRPCRouter({
  products: productsRouter,
  productVariants: productVariantsRouter,
  brands: brandsRouter,
  categories: categoriesRouter,
  media: mediaRouter,
  s3: s3Router,
  orders: adminOrdersRouter,
  inventoryItems: inventoryItemsRouter,
  users: usersRouter,
  addresses: addressesRouter,
  attributes: attributesRouter,
  attributeValues: attributeValuesRouter,
  reviews: reviewsRouter,
  dashboard: dashboardRouter,
  settings: settingsRouter,
});
