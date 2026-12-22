import { createTRPCRouter } from "#server/api/init.ts";
import { userProductsRouter } from "./products";
import { userBrandsRouter } from "./brands";
import { userCategoriesRouter } from "./categories";
import { userCartsRouter } from "./carts";
import { userCheckoutRouter } from "./checkout";
import { userOrdersRouter } from "./orders";
import { userGeocodingRouter } from "./geocoding";

export const publicRouter = createTRPCRouter({
  products: userProductsRouter,
  brands: userBrandsRouter,
  categories: userCategoriesRouter,
  carts: userCartsRouter,
  checkout: userCheckoutRouter,
  orders: userOrdersRouter,
  geocoding: userGeocodingRouter,
});
