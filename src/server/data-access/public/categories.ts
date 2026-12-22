import { productRating } from "../common/product-rating";
import {
  isNull,
  sql,
  eq,
  gt,
  or,
  count,
  and,
  inArray,
  gte,
  lte,
  asc,
} from "drizzle-orm";
import type { CategoryTree } from "#lib/schemas/entities/category.ts";
import { db } from "#server/db/index.ts";
import {
  brands,
  categories,
  inventoryItems,
  media,
  products,
} from "#server/db/schema/index.ts";
import {
  attributes,
  attributeValues,
  categoryAttributes,
} from "#server/db/schema/attributes.ts";
import type { Pagination } from "../common/types";
import type { CategoryProductsFilters } from "#lib/schemas/contracts/public/categories.ts";
import { getCategoryIdsBySlug } from "../common/category-ids";
import { variantsCTE } from "../common/cte";
import { listedPriceSql, listedSql } from "../common/purchasable";
import {
  getProductsOrdering,
  type ProductsSortBy,
} from "../common/products-ordering";
import { alias } from "drizzle-orm/pg-core";
import type { Locale } from "#lib/i18n/routing.ts";
import { englishFallback, localized } from "../common/localized";

/** A category's name and description in `locale`, and which of them fell back to English. */
function localizedCopy(locale: Locale) {
  return {
    name: localized<string>(categories.name, categories.name_ar, locale),
    description: localized<string | null>(
      categories.description,
      categories.description_ar,
      locale,
    ),
    fallback: {
      name: englishFallback(categories.name, categories.name_ar, locale),
      description: englishFallback(
        categories.description,
        categories.description_ar,
        locale,
      ),
    },
  };
}

export const _categories = {
  queries: {
    async findAll(
      {
        filters,
      }: {
        filters?: Partial<{
          root: boolean;
        }>;
      } = {},
      locale: Locale,
    ) {
      const copy = localizedCopy(locale);
      if (filters?.root) {
        return db
          .select({
            id: categories.id,
            name: copy.name,
            fallback: { name: copy.fallback.name },
            icon: categories.icon,
            slug: categories.slug,
            created_at: categories.created_at,
          })
          .from(categories)
          .where(isNull(categories.parent_id));
      }

      const columns = sql`
        categories.id,
        categories.parent_id,
        categories.icon,
        categories.slug,
        categories.created_at,
        ${copy.name} AS name,
        ${copy.description} AS description,
        jsonb_build_object(
          'name', ${copy.fallback.name},
          'description', ${copy.fallback.description}
        ) AS fallback
      `;
      const query = sql<{ tree: string }[]>`
        WITH RECURSIVE all_categories AS (
          SELECT ${columns}, 0 AS level
          FROM categories
          WHERE parent_id IS NULL

          UNION ALL

          SELECT ${columns}, all_categories.level + 1
          FROM categories
          INNER JOIN all_categories
            ON all_categories.id = categories.parent_id
        ),

        all_categories_agg AS (
          SELECT
            all_categories.*,
            'null'::jsonb AS children -- leaf nodes has null childrens
          FROM all_categories
          WHERE
            level = (SELECT max(level) FROM all_categories) -- get leaf nodes

          UNION ALL -- Use UNION ALL for recursive CTEs

          SELECT
            (branch_parent).*, -- Select all columns from the branch_parent row
            jsonb_strip_nulls(
              jsonb_agg(
                branch_child - 'parent_id' - 'level'
                ORDER BY
                  branch_child->>'name'
              ) FILTER (
                WHERE
                  branch_child->>'parent_id' = (branch_parent).id::text
              )
            ) AS children -- Alias the aggregated column as 'children'
          FROM (
            SELECT
              branch_parent, -- Pass the entire branch_parent row as a single composite type
              to_jsonb(branch_child) AS branch_child
            FROM all_categories AS branch_parent -- Use AS for clarity
            INNER JOIN all_categories_agg AS branch_child
              ON branch_child.level = branch_parent.level + 1
          ) AS branch_join_results -- Give the derived table an alias
          GROUP BY
            branch_parent -- Group by the entire composite type (the parent row)
        )
        SELECT
          jsonb_pretty(jsonb_agg(to_jsonb(all_categories_agg) - 'parent_id' - 'level')) AS tree
        FROM all_categories_agg
        WHERE
          level = 0;
      `;

      // fuck the ORM, use raw SQL
      const result = (await db.execute(query))[0]!.tree as string;
      return JSON.parse(result ?? "[]") as CategoryTree[]; // this is validated on the router level
    },

    /** Every category, sub-categories included: each has its own page. */
    async findAllSlugs() {
      return db
        .select({
          slug: categories.slug,
        })
        .from(categories);
    },

    /**
     * Categories, at any depth, whose page lists at least one product: one
     * that is published, not archived and in stock, on backorder or coming soon, in the
     * category or any of its sub-categories.
     */
    async findWithLiveProducts() {
      return db.execute<{ id: string; slug: string; updatedAt: string }>(sql`
        WITH RECURSIVE subtree AS (
          SELECT id AS root_id, id FROM ${categories}

          UNION ALL

          SELECT subtree.root_id, child.id
          FROM ${categories} AS child
          INNER JOIN subtree ON child.parent_id = subtree.id
        )
        SELECT
          c.id,
          c.slug,
          -- ISO in UTC, as drizzle reads these columns; the raw string would
          -- be parsed as local time
          to_char(c.updated_at, 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "updatedAt"
        FROM ${categories} AS c
        WHERE EXISTS (
          SELECT 1
          FROM subtree
          INNER JOIN ${products} ON ${products.categoryId} = subtree.id
          WHERE subtree.root_id = c.id
            AND ${products.published} = true
            AND ${products.archived} = false
            AND ${listedSql()}
        )
        ORDER BY c.id
      `);
    },

    /**
     * Direct sub-categories of the category identified by `slug`
     */
    async findChildren(slug: string, locale: Locale) {
      const parent = alias(categories, "parent_category");
      const copy = localizedCopy(locale);

      return db
        .select({
          id: categories.id,
          name: copy.name,
          fallback: { name: copy.fallback.name },
          icon: categories.icon,
          slug: categories.slug,
        })
        .from(categories)
        .innerJoin(parent, eq(categories.parent_id, parent.id))
        .where(eq(parent.slug, slug))
        .orderBy(asc(copy.name));
    },

    async getRoots(locale: Locale) {
      const copy = localizedCopy(locale);
      return db
        .select({
          id: categories.id,
          name: copy.name,
          fallback: { name: copy.fallback.name },
          icon: categories.icon,
          slug: categories.slug,
          created_at: categories.created_at,
          coverUrl: media.url,
        })
        .from(categories)
        .leftJoin(media, eq(categories.cover_media_id, media.id))
        .where(isNull(categories.parent_id));
    },

    getProductsPage: async ({
      cursor,
      pageSize,
      filters,
      slug,
      sortBy,
      locale,
      excludeComingSoon,
    }: Pagination<Record<string, unknown>, ProductsSortBy> & {
      filters?: CategoryProductsFilters;
      slug: string;
      locale: Locale;
      excludeComingSoon?: boolean;
    }) => {
      const copy = localizedCopy(locale);
      const brandsMedia = alias(media, "brands_media");

      // this might need future refactoring I don't think this query is as optimal as it could be
      const fragments =
        filters?.attributes.map(
          _categories.queries.helpers.existsFragmentForFilter,
        ) ?? [];
      const [categoryIds, [category]] = await Promise.all([
        getCategoryIdsBySlug(slug),
        db
          .select({ id: categories.id })
          .from(categories)
          .where(eq(categories.slug, slug)),
      ]);

      // the page's own category orders it, not the sub-category a product sits in
      const { orderBy, cursorWhere } = getProductsOrdering(
        sortBy,
        cursor,
        category?.id,
      );
      const preds = [
        cursorWhere,
        eq(products.published, true),
        eq(products.archived, false),
        excludeComingSoon ? eq(products.comingSoon, false) : undefined,
        inArray(categories.id, categoryIds),
        ...fragments,
      ];

      const availabilityPredicate = sql`(
        ${products.allowBackorder}
        OR
        ${products.comingSoon}
        OR
        coalesce(${inventoryItems.quantity}, 0) > 0
        OR
        coalesce((${variantsCTE.json} @@ '$.stock > 0'), false)
      )`;

      if (filters?.brands) {
        preds.push(inArray(brands.slug, filters.brands));
      }

      if (filters?.price?.min) {
        preds.push(gte(listedPriceSql(products.id), filters.price.min));
      }
      if (filters?.price?.max) {
        preds.push(lte(listedPriceSql(products.id), filters.price.max));
      }

      return db
        .with(variantsCTE)
        .select({
          id: products.id,
          slug: products.slug,
          title: products.title,
          price: listedPriceSql(products.id),
          strikeThroughPrice: products.strikeThroughPrice,
          summary: localized<string>(
            products.summary,
            products.summaryAr,
            locale,
          ),
          trending: sql<boolean>`${products.pinnedPosition} is not null`,
          rating: productRating,
          featureTags: products.featureTags,
          comingSoon: products.comingSoon,
          thumbnailUrl: media.url,
          stock: inventoryItems.quantity,
          category: {
            name: copy.name,
            slug: categories.slug,
          },
          fallback: {
            summary: englishFallback(
              products.summary,
              products.summaryAr,
              locale,
            ),
            category: copy.fallback.name,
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
        .where(and(availabilityPredicate, ...preds))
        .orderBy(...orderBy)
        .limit(pageSize + 1);
    },

    async getAttributes(slug: string) {
      type Value = {
        id: number;
        value: string;
        slug: string;
      };
      const attributeValuesCTE = db.$with("attribute_values_cte").as(
        db
          .select({
            attributeId: attributes.id,
            attributeType: attributes.type,
            values: sql<Value[]>`
              coalesce(
                jsonb_agg(
                  jsonb_build_object(
                    'id', ${attributeValues.id},
                    'value', ${attributeValues.value},
                    'slug', ${attributeValues.slug}
                  ) order by ${attributeValues.id}
                ) filter (where ${attributeValues.id} is not null),
                '[]'::jsonb
              )
            `.as("attribute_values_json"),
          })
          .from(attributes)
          .leftJoin(
            attributeValues,
            eq(attributes.id, attributeValues.attributeId),
          )
          .groupBy(attributes.id, attributes.type)
          .having(
            or(
              eq(attributes.type, "BOOLEAN"),
              gt(count(attributeValues.id), 0),
            ),
          ),
      );

      return db
        .with(attributeValuesCTE)
        .select({
          name: attributes.name,
          slug: attributes.slug,
          type: attributes.type,
          values: attributeValuesCTE.values,
        })
        .from(attributes)
        .rightJoin(
          attributeValuesCTE,
          eq(attributes.id, attributeValuesCTE.attributeId),
        )
        .leftJoin(
          categoryAttributes,
          eq(attributes.id, categoryAttributes.attributeId),
        )
        .leftJoin(categories, eq(categoryAttributes.categoryId, categories.id))
        .where(eq(categories.slug, slug));
    },

    helpers: {
      existsFragmentForFilter: (
        filter: CategoryProductsFilters["attributes"][number],
      ) => {
        // extract type & attr
        const [kind, attr] = filter.type.split(".", 2);

        if (kind === "multi") {
          const vals = filter.value as string[];

          // build the array manually cause drizzle is spreading it
          const valsSqlElements = vals.map((v) => sql`${v}`); // each becomes its own param
          const valsArraySql = sql`ARRAY[${sql.join(valsSqlElements, sql`, `)}]::text[]`;

          return sql`EXISTS (
            SELECT 1
            FROM product_attribute_values pav
            JOIN attribute_values av ON av.id = pav.attribute_value_id
            JOIN attributes a ON a.id = av.attribute_id
            WHERE pav.product_id = products.id
              AND a.slug = ${attr}
              AND av.slug = ANY(${valsArraySql})
          )`;
        }

        if (kind === "select") {
          const val = filter.value as string;
          return sql`EXISTS (
            SELECT 1
            FROM product_attribute_values pav
            JOIN attribute_values av ON av.id = pav.attribute_value_id
            JOIN attributes a ON a.id = av.attribute_id
            WHERE pav.product_id = products.id
              AND a.slug = ${attr}
              AND av.slug = ${val}
          )`;
        }

        if (kind === "bool") {
          const boolVal = filter.value as boolean;

          // we store booleans as 'true'/'false' in attribute_values.slug
          const slug = boolVal ? "true" : "false";
          return sql`EXISTS (
            SELECT 1
            FROM product_attribute_values pav
            JOIN attribute_values av ON av.id = pav.attribute_value_id
            JOIN attributes a ON a.id = av.attribute_id
            WHERE pav.product_id = products.id
              AND a.slug = ${attr}
              AND av.slug = ${slug}
          )`;
        }

        throw new Error("unsupported filter kind");
      },
    },
  },
};
