import { productRating } from "../common/product-rating";
import {
  and,
  eq,
  gte,
  ilike,
  inArray,
  isNull,
  lte,
  max,
  min,
  sql,
} from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import type { JSONContent } from "@tiptap/core";
import { db } from "#server/db/index.ts";
import {
  brands,
  categories,
  inventoryItems,
  media,
  products,
  productsMedia,
  reviews,
  seo,
} from "#server/db/schema/index.ts";
import { getCategoryIdsBySlug } from "../common/category-ids";
import { fullVariantsCTE, variantsCTE, type FullVariant } from "../common/cte";
import { listedPriceSql } from "../common/purchasable";
import type { Pagination } from "../common/types";
import {
  getProductsOrdering,
  type ProductsSortBy,
} from "../common/products-ordering";
import type { Locale } from "#lib/i18n/routing.ts";
import { englishFallback, localized } from "../common/localized";

/** A product's summary in `locale`; titles, brands and options stay as entered. */
function localizedSummary(locale: Locale) {
  return localized<string>(products.summary, products.summaryAr, locale);
}

const productSelection = {
  price: products.price,
  allowBackorder: products.allowBackorder,
  comingSoon: products.comingSoon,
  stock: inventoryItems.quantity,
  variants: sql<FullVariant[]>`coalesce(${fullVariantsCTE.json}, '[]'::jsonb)`,
  // the admin's option and value order; a variant's `options` object can't carry it, since jsonb sorts its keys
  options: sql<{ name: string; values: string[] }[]>`coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'name', po.name,
        'values', (
          select coalesce(jsonb_agg(pov.value order by pov."order", pov.id), '[]'::jsonb)
          from product_option_values pov
          where pov.product_option_id = po.id
        )
      )
      order by po."order", po.id
    )
    from product_options po
    where po.product_id = ${products.id}
  ), '[]'::jsonb)`,
};

const productInventory = and(
  eq(inventoryItems.productId, products.id),
  isNull(inventoryItems.productVariantId),
);

export const _products = {
  queries: {
    getPage: async ({
      cursor,
      pageSize,
      filters,
      sortBy,
      locale,
    }: Pagination<
      {
        title: string;
        brands: string[];
        categories: string[];
        price: {
          min: number;
          max: number;
        };
      },
      ProductsSortBy
    > & { locale: Locale }) => {
      const { orderBy, cursorWhere } = getProductsOrdering(sortBy, cursor);
      const whereClause = [
        cursorWhere,
        eq(products.published, true),
        eq(products.archived, false),
      ];
      if (filters?.title) {
        whereClause.push(ilike(products.title, `%${filters.title}%`));
      }
      if (filters?.brands) {
        whereClause.push(inArray(brands.slug, filters.brands));
      }
      if (filters?.categories) {
        const categoriesIds = new Set<number>();
        await Promise.all(
          filters.categories.map(async (categorySlug) => {
            const ids = await getCategoryIdsBySlug(categorySlug);
            ids.forEach((id) => categoriesIds.add(id));
          }),
        );

        whereClause.push(inArray(categories.id, Array.from(categoriesIds)));
      }

      if (filters?.price?.min) {
        whereClause.push(gte(listedPriceSql(products.id), filters.price.min));
      }
      if (filters?.price?.max) {
        whereClause.push(lte(listedPriceSql(products.id), filters.price.max));
      }

      const brandsMedia = alias(media, "brands_media");
      return db
        .with(variantsCTE)
        .select({
          id: products.id,
          slug: products.slug,
          title: products.title,
          price: listedPriceSql(products.id),
          strikeThroughPrice: products.strikeThroughPrice,
          summary: localizedSummary(locale),
          trending: sql<boolean>`${products.pinnedPosition} is not null`,
          rating: productRating,
          featureTags: products.featureTags,
          comingSoon: products.comingSoon,
          thumbnailUrl: media.url,
          stock: inventoryItems.quantity,
          category: {
            name: localized<string>(
              categories.name,
              categories.name_ar,
              locale,
            ),
            slug: categories.slug,
          },
          fallback: {
            summary: englishFallback(
              products.summary,
              products.summaryAr,
              locale,
            ),
            category: englishFallback(
              categories.name,
              categories.name_ar,
              locale,
            ),
          },
          brand: {
            name: brands.name,
            logoUrl: brandsMedia.url,
          },
          variants: variantsCTE.json,
        })
        .from(products)
        .leftJoin(brands, eq(products.brandId, brands.id))
        .leftJoin(categories, eq(products.categoryId, categories.id))
        .leftJoin(media, eq(products.thumbnailMediaId, media.id))
        .leftJoin(
          inventoryItems,
          and(
            eq(inventoryItems.productId, products.id),
            isNull(inventoryItems.productVariantId),
          ),
        )
        .leftJoin(brandsMedia, eq(brands.logoMediaId, brandsMedia.id))
        .leftJoin(variantsCTE, eq(variantsCTE.productId, products.id))
        .where(
          and(
            sql`(
                ${products.allowBackorder}
                OR
                ${products.comingSoon}
                OR
                coalesce(${inventoryItems.quantity}, 0) > 0
                OR
                ${variantsCTE.json} @@ '$.stock > 0'
              )`,
            ...whereClause,
          ),
        )
        .limit(pageSize + 1)
        .orderBy(...orderBy);
    },

    findBySlug: async (
      slug: string,
      {
        // the admin's product summary also shows drafts
        includeDrafts = false,
        locale,
      }: { includeDrafts?: boolean; locale: Locale },
    ) => {
      const brandsMedia = alias(media, "brands_media");

      const productMediaSubQuery = db
        .select({
          productId: productsMedia.productId,
          json: sql<string[]>`
            jsonb_agg(${media.url} order by ${productsMedia.order}, ${productsMedia.id})
          `.as("media_json"),
        })
        .from(productsMedia)
        .leftJoin(media, eq(productsMedia.mediaId, media.id))
        .groupBy(productsMedia.productId)
        .as("product_media");

      return db
        .with(fullVariantsCTE)
        .select({
          ...productSelection,
          id: products.id,
          title: products.title,
          strikeThroughPrice: products.strikeThroughPrice,
          summary: localizedSummary(locale),
          description: localized<JSONContent>(
            products.description,
            products.descriptionAr,
            locale,
          ),
          fallback: {
            summary: englishFallback(
              products.summary,
              products.summaryAr,
              locale,
            ),
            description: englishFallback(
              products.description,
              products.descriptionAr,
              locale,
            ),
          },
          published: products.published,
          condition: products.condition,
          categoryId: products.categoryId,

          brand: {
            name: brands.name,
            logoUrl: brandsMedia.url,
          },

          thumbnailUrl: sql<string>`${media.url}`,
          media: sql<
            string[]
          >`coalesce(${productMediaSubQuery.json}, '[]'::jsonb)`,
          seo: {
            pageTitle: seo.pageTitle,
            urlHandler: seo.urlHandler,
            metaDescription: seo.metaDescription,
          },
        })
        .from(products)
        .leftJoin(brands, eq(products.brandId, brands.id))
        .leftJoin(brandsMedia, eq(brands.logoMediaId, brandsMedia.id))

        .leftJoin(fullVariantsCTE, eq(fullVariantsCTE.productId, products.id))
        .leftJoin(
          productMediaSubQuery,
          eq(productMediaSubQuery.productId, products.id),
        )
        .leftJoin(media, eq(media.id, products.thumbnailMediaId))
        .leftJoin(inventoryItems, productInventory)
        .leftJoin(seo, eq(seo.productId, products.id))

        .where(
          and(
            eq(products.slug, slug),
            includeDrafts ? undefined : eq(products.published, true),
            eq(products.archived, false),
          ),
        )
        .limit(1)
        .then(([product]) => product);
    },

    /**
     * Everything the product page's metadata and structured data need, without
     * the description or the variants.
     */
    findMetadata: async (slug: string, locale: Locale) => {
      const productMedia = db
        .select({
          productId: productsMedia.productId,
          urls: sql<string[]>`
            jsonb_agg(${media.url} order by ${productsMedia.order}, ${productsMedia.id})
          `.as("media_urls"),
        })
        .from(productsMedia)
        .innerJoin(media, eq(productsMedia.mediaId, media.id))
        .groupBy(productsMedia.productId)
        .as("product_media");

      return db
        .select({
          id: products.id,
          slug: products.slug,
          title: products.title,
          summary: localizedSummary(locale),
          price: listedPriceSql(products.id),
          strikeThroughPrice: products.strikeThroughPrice,
          condition: products.condition,
          categoryId: products.categoryId,
          updatedAt: products.updatedAt,
          brand: {
            name: brands.name,
          },
          thumbnailUrl: sql<string>`${media.url}`,
          media: sql<string[]>`coalesce(${productMedia.urls}, '[]'::jsonb)`,
          reviews: {
            count: sql<number>`(
              select count(*)::int from ${reviews}
              where ${reviews.productId} = ${products.id}
            )`,
            averageRating: sql<number | null>`(
              select avg(${reviews.rating})::float from ${reviews}
              where ${reviews.productId} = ${products.id}
            )`,
          },
          seo: {
            pageTitle: locale === "ar" ? seo.pageTitleAr : seo.pageTitle,
            metaDescription:
              locale === "ar" ? seo.metaDescriptionAr : seo.metaDescription,
          },
        })
        .from(products)
        .leftJoin(brands, eq(products.brandId, brands.id))
        .leftJoin(media, eq(products.thumbnailMediaId, media.id))
        .leftJoin(productMedia, eq(productMedia.productId, products.id))
        .leftJoin(seo, eq(seo.productId, products.id))
        .where(
          and(
            eq(products.slug, slug),
            eq(products.published, true),
            eq(products.archived, false),
          ),
        )
        .limit(1)
        .then(([product]) => product);
    },

    findMerchantFeedProducts: () =>
      db
        .with(fullVariantsCTE)
        .select({
          ...productSelection,
          id: products.id,
          slug: products.slug,
          title: products.title,
          summary: products.summary,
          condition: products.condition,
          brand: brands.name,
          thumbnailUrl: media.url,
        })
        .from(products)
        .innerJoin(brands, eq(products.brandId, brands.id))
        .innerJoin(media, eq(products.thumbnailMediaId, media.id))
        .leftJoin(fullVariantsCTE, eq(fullVariantsCTE.productId, products.id))
        .leftJoin(inventoryItems, productInventory)
        .where(and(eq(products.published, true), eq(products.archived, false)))
        .orderBy(products.id),

    findAllSlugs: async () => {
      return db
        .select({
          slug: products.slug,
        })
        .from(products)
        .where(and(eq(products.published, true), eq(products.archived, false)));
    },

    /** The cheapest and dearest live product, optionally in a category or any of its subcategories; null when none. */
    getPriceRange: async (filters?: Partial<{ categorySlug: string }>) => {
      const where = [
        eq(products.published, true),
        eq(products.archived, false),
      ];

      if (filters?.categorySlug) {
        const categoryIds = await getCategoryIdsBySlug(filters.categorySlug);
        if (categoryIds.length === 0) return null;
        where.push(inArray(products.categoryId, categoryIds));
      }

      const [range] = await db
        .select({
          min: min(listedPriceSql(products.id)).mapWith(Number),
          max: max(listedPriceSql(products.id)).mapWith(Number),
        })
        .from(products)
        .where(and(...where));

      return range?.min != null && range.max != null
        ? { min: range.min, max: range.max }
        : null;
    },
  },
};
