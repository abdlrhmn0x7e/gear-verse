import type { ProductsGetPageInput } from "#lib/schemas/contracts/public/products.ts";
import { paginate } from "../helpers/pagination";
import { data } from "#server/data-access/index.ts";
import { AppError } from "#lib/errors/app-error.ts";
import { tryCatch } from "#lib/utils/try-catch.ts";
import type { Locale } from "#lib/i18n/routing.ts";

export const _products = {
  queries: {
    getPage: (input: ProductsGetPageInput) => {
      return paginate({ input, getPage: data.public.products.queries.getPage });
    },

    findBySlug: async (slug: string, locale: Locale, includeDrafts = false) => {
      const { data: product, error } = await tryCatch(
        data.public.products.queries.findBySlug(slug, {
          includeDrafts,
          locale,
        }),
      );
      if (error) {
        console.error("Error getting product by slug:", error);
        throw new AppError("Couldn't get product", "INTERNAL", {
          cause: error,
        });
      }

      if (!product) {
        throw new AppError("Product not found", "NOT_FOUND");
      }

      return product;
    },

    findMetadata: async (slug: string, locale: Locale) => {
      const { data: product, error } = await tryCatch(
        data.public.products.queries.findMetadata(slug, locale),
      );
      if (error) {
        console.error("Error getting product by slug:", error);
        throw new AppError("Couldn't get product", "INTERNAL", {
          cause: error,
        });
      }

      if (!product) {
        throw new AppError("Product not found", "NOT_FOUND");
      }

      return product;
    },

    getPriceRange: (filters?: Partial<{ categorySlug: string }>) => {
      return data.public.products.queries.getPriceRange(filters);
    },

    findMerchantFeedProducts: () =>
      data.public.products.queries.findMerchantFeedProducts(),

    findAllSlugs: async () => {
      const slugs = await data.public.products.queries.findAllSlugs();

      return slugs;
    },
  },
};
