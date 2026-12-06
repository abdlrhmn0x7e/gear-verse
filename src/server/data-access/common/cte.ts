import { sql, eq, and } from "drizzle-orm";
import { QueryBuilder } from "drizzle-orm/pg-core";
import {
  inventoryItems,
  media,
  productOptions,
  productOptionValues,
  productOptionValuesVariants,
  productVariants,
} from "#server/db/schema/index.ts";

/**
 * A variant's option values ("Red", "Large") in the order its options are
 * listed on the product. Needs `productOptions` joined to the option values.
 */
export const orderedOptionValues = sql<
  string[]
>`jsonb_agg(${productOptionValues.value} order by ${productOptions.order}, ${productOptions.id})`;

// built without a database client: these are created at module load, outside any request, and queries that use them
// run on the request's own client
const db = new QueryBuilder();

export const variantValuesCTE = db.$with("variant_values").as(
  db
    .select({
      id: productVariants.id,
      values: orderedOptionValues.as("values"),
    })
    .from(productVariants)
    .leftJoin(
      productOptionValuesVariants,
      eq(productVariants.id, productOptionValuesVariants.productVariantId),
    )
    .leftJoin(
      productOptionValues,
      eq(
        productOptionValuesVariants.productOptionValueId,
        productOptionValues.id,
      ),
    )
    .leftJoin(
      productOptions,
      eq(productOptionValues.productOptionId, productOptions.id),
    )
    .where(eq(productVariants.archived, false))
    .groupBy(productVariants.id),
);

export const fullVariantValuesCTE = db.$with("variant_values").as(
  db
    .select({
      id: productVariants.id,
      options: sql<Record<string, { id: number; value: string }>>`
						jsonb_object_agg(
              ${productOptions.name}, jsonb_build_object(
                'id', ${productOptionValues.id},
                'value', ${productOptionValues.value}
              )
						)
					`.as("values"),
    })
    .from(productVariants)
    .leftJoin(
      productOptionValuesVariants,
      eq(productVariants.id, productOptionValuesVariants.productVariantId),
    )
    .leftJoin(
      productOptionValues,
      eq(
        productOptionValuesVariants.productOptionValueId,
        productOptionValues.id,
      ),
    )
    .leftJoin(
      productOptions,
      eq(productOptionValues.productOptionId, productOptions.id),
    )
    .where(eq(productVariants.archived, false))
    .groupBy(productVariants.id),
);

export const variantsCTE = db.$with("variants").as(
  db
    .with(variantValuesCTE)
    .select({
      productId: productVariants.productId,
      json: sql<
        {
          id: number;
          overridePrice: number | null;
          thumbnailUrl: string | null;
          stock: number;
          values: string[];
        }[]
      >`jsonb_agg(
          jsonb_build_object(
            'id', ${productVariants.id},
            'overridePrice', ${productVariants.overridePrice},
            'thumbnailUrl', ${media.url},
            'stock', ${inventoryItems.quantity},
            'values', ${variantValuesCTE.values}
          )
      )`.as("json"),
    })
    .from(productVariants)
    .leftJoin(variantValuesCTE, eq(productVariants.id, variantValuesCTE.id))
    .leftJoin(
      inventoryItems,
      and(
        eq(inventoryItems.productVariantId, productVariants.id),
        eq(inventoryItems.productId, productVariants.productId),
      ),
    )
    .leftJoin(media, eq(productVariants.thumbnailMediaId, media.id))
    .where(eq(productVariants.archived, false))
    .groupBy(productVariants.productId),
);

export type FullVariant = {
  id: number;
  overridePrice: number | null;
  thumbnailUrl: string | null;
  stock: number;
  options: Record<
    string,
    {
      id: number;
      value: string;
    }
  >;
};

export const fullVariantsCTE = db.$with("variants").as(
  db
    .with(fullVariantValuesCTE)
    .select({
      productId: productVariants.productId,
      json: sql<FullVariant[]>`jsonb_agg(
          jsonb_build_object(
            'id', ${productVariants.id},
            'overridePrice', ${productVariants.overridePrice},
            'thumbnailUrl', ${media.url},
            'stock', ${inventoryItems.quantity},
            'options', ${fullVariantValuesCTE.options}
          )
      )`.as("variants_json"),
    })
    .from(productVariants)
    .leftJoin(
      fullVariantValuesCTE,
      eq(fullVariantValuesCTE.id, productVariants.id),
    )
    .leftJoin(
      inventoryItems,
      and(
        eq(inventoryItems.productVariantId, productVariants.id),
        eq(inventoryItems.productId, productVariants.productId),
      ),
    )
    .leftJoin(media, eq(productVariants.thumbnailMediaId, media.id))
    .where(eq(productVariants.archived, false))
    .groupBy(productVariants.productId),
);
