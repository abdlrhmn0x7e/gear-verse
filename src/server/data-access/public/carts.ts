import { AppError } from "#lib/errors/app-error.ts";
import { db } from "#server/db/index.ts";
import {
  cartItems,
  carts,
  inventoryItems,
  media,
  productOptions,
  productOptionValues,
  productOptionValuesVariants,
  products,
  productVariants,
} from "#server/db/schema/index.ts";
import { orderedOptionValues } from "../common/cte";
import { and, desc, eq, gt, isNull, isNotNull, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

type NewCart = typeof carts.$inferInsert;
type NewCartItem = typeof cartItems.$inferInsert;

// A reservation can bypass the stock limit, but it still needs a valid option.
const noActiveVariants = sql`not exists (
  select 1 from ${productVariants} as active_variant
  where active_variant.product_id = ${products.id} and not active_variant.archived
)`;

export const _carts = {
  queries: {
    findCartId: async (userId: number) => {
      return db
        .select({ id: carts.id })
        .from(carts)
        .where(eq(carts.userId, userId))
        .limit(1)
        .then(([res]) => res);
    },

    find: async (userId: number) => {
      const variantValues = db.$with("variant_values").as(
        db
          .select({
            id: sql<number>`${productVariants.id}`.as("variant_values_id"),
            values: orderedOptionValues.as("values"),
          })
          .from(productVariants)
          .leftJoin(
            productOptionValuesVariants,
            eq(
              productVariants.id,
              productOptionValuesVariants.productVariantId,
            ),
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
          .groupBy(productVariants.id),
      );

      const variantsInventory = alias(inventoryItems, "variants_inventory");
      const productsInventory = alias(inventoryItems, "products_inventory");
      const productThumbnail = alias(media, "product_thumbnail");
      const variantThumbnail = alias(media, "variant_thumbnail");

      const items = db
        .with(variantValues)
        .select({
          id: sql<number>`${cartItems.id}`.as("cart_item_id"),
          cartId: sql<number>`${cartItems.cartId}`.as("cart_item_cart_id"),

          quantity: cartItems.quantity,
          productId: sql<number>`${products.id}`.as("cart_item_product_id"),
          title: products.title,

          productVariantId: sql<number>`${productVariants.id}`.as(
            "cart_item_product_variant_id",
          ),
          values: variantValues.values,

          price:
            sql`coalesce(${productVariants.overridePrice}, ${products.price})`.as(
              "price",
            ),
          thumbnailUrl:
            sql`coalesce(${variantThumbnail.url}, ${productThumbnail.url})`.as(
              "thumbnailUrl",
            ),

          stock:
            sql`coalesce(${variantsInventory.quantity}, ${productsInventory.quantity})`.as(
              "stock",
            ),
          allowBackorder: products.allowBackorder,
          comingSoon: products.comingSoon,

          available: sql<boolean>`(
            ${products.published}
            AND NOT ${products.archived}
            AND (
              (${cartItems.productVariantId} IS NULL AND ${noActiveVariants})
              OR (${productVariants.id} IS NOT NULL AND NOT ${productVariants.archived})
            )
          )`.as("available"),
        })
        .from(cartItems)
        .leftJoin(products, eq(cartItems.productId, products.id))
        .leftJoin(
          productVariants,
          and(
            eq(products.id, productVariants.productId),
            eq(cartItems.productVariantId, productVariants.id),
          ),
        )
        .leftJoin(variantValues, eq(productVariants.id, variantValues.id))

        .leftJoin(
          variantsInventory,
          and(
            eq(variantsInventory.productId, products.id),
            eq(variantsInventory.productVariantId, productVariants.id),
          ),
        )
        .leftJoin(
          productsInventory,
          and(
            eq(productsInventory.productId, products.id),
            isNull(productsInventory.productVariantId),
          ),
        )

        .leftJoin(
          productThumbnail,
          eq(products.thumbnailMediaId, productThumbnail.id),
        )

        .leftJoin(
          variantThumbnail,
          eq(productVariants.thumbnailMediaId, variantThumbnail.id),
        )
        .orderBy(desc(cartItems.id))
        .as("items");

      type CartItem = {
        id: number;

        productId: number;
        title: string;

        productVariantId: number | null;

        quantity: number;
        stock: number;
        allowBackorder: boolean;
        comingSoon: boolean;
        available: boolean;

        price: number;
        thumbnailUrl: string;

        values: string[] | null;
      };

      const itemsJson = db
        .select({
          cartId: items.cartId,
          json: sql<CartItem[]>`
            jsonb_agg(
              jsonb_build_object(
                'id', ${items.id},
                'quantity', ${items.quantity},
                'productId', ${items.productId},
                'productVariantId', ${items.productVariantId},
                'stock', ${items.stock},
                'allowBackorder', ${items.allowBackorder},
                'comingSoon', ${items.comingSoon},
                'available', ${items.available},
                'title', ${items.title},
                'price', ${items.price},
                'thumbnailUrl', ${items.thumbnailUrl},
                'values', ${items.values}
              )
            )
        `.as("json"),
        })
        .from(items)
        .groupBy(items.cartId)
        .as("items_json");

      return db
        .select({
          id: carts.id,
          items: sql<CartItem[]>`coalesce(${itemsJson.json}, '[]'::jsonb)`.as(
            "items",
          ),
        })
        .from(carts)
        .where(eq(carts.userId, userId))
        .leftJoin(itemsJson, eq(carts.id, itemsJson.cartId))
        .then(([res]) => res ?? null);
    },
  },

  mutations: {
    create: async (cart: NewCart) => {
      return db
        .insert(carts)
        .values(cart)
        .onConflictDoNothing({
          target: [carts.userId],
        })
        .returning({ id: carts.id })
        .then(([res]) => res);
    },

    addItem: async (item: NewCartItem) => {
      return db.transaction(async (tx) => {
        // only published, non-archived products (and live variants) can be bought
        const [purchasable] = await tx
          .select({
            allowBackorder: products.allowBackorder,
            comingSoon: products.comingSoon,
          })
          .from(products)
          .leftJoin(
            productVariants,
            and(
              eq(productVariants.productId, products.id),
              eq(productVariants.id, item.productVariantId ?? 0),
            ),
          )
          .where(
            and(
              eq(products.id, item.productId),
              eq(products.published, true),
              eq(products.archived, false),
              item.productVariantId
                ? eq(productVariants.archived, false)
                : noActiveVariants,
            ),
          )
          .limit(1)
          .for("share", { of: products });

        // bad requests reach the customer as is, so these say what went wrong
        if (!purchasable) {
          throw new AppError(
            "This product is no longer available",
            "BAD_REQUEST",
          );
        }

        let stock: number;

        if (item.productVariantId) {
          const [variant] = await tx
            .select({ stock: inventoryItems.quantity })
            .from(inventoryItems)
            .where(
              and(
                eq(inventoryItems.productId, item.productId),
                eq(inventoryItems.productVariantId, item.productVariantId),
              ),
            )
            .limit(1);

          stock = variant?.stock ?? 0;
        } else {
          const [product] = await tx
            .select({ stock: inventoryItems.quantity })
            .from(inventoryItems)
            .where(
              and(
                eq(inventoryItems.productId, item.productId),
                isNull(inventoryItems.productVariantId),
              ),
            )
            .limit(1);

          stock = product?.stock ?? 0;
        }

        // backorder products sell past their stock
        const allowBackorder =
          purchasable.comingSoon || purchasable.allowBackorder;

        if (!allowBackorder && stock <= 0) {
          throw new AppError("This product is out of stock", "BAD_REQUEST");
        }

        const target = item.productVariantId
          ? [cartItems.cartId, cartItems.productId, cartItems.productVariantId]
          : [cartItems.cartId, cartItems.productId];
        const targetWhere = item.productVariantId
          ? isNotNull(cartItems.productVariantId)
          : isNull(cartItems.productVariantId);

        const [updated] = await tx
          .insert(cartItems)
          .values(item)
          .onConflictDoUpdate({
            target,
            targetWhere,
            set: {
              quantity: sql`${cartItems.quantity} + 1`,
            },
          })
          .returning({ id: cartItems.id, quantity: cartItems.quantity });

        // throwing rolls the quantity bump back
        if (!allowBackorder && stock < (updated?.quantity ?? 1)) {
          throw new AppError(
            `Only ${stock} left in stock, and your cart already has them all`,
            "BAD_REQUEST",
          );
        }

        return updated;
      });
    },

    removeItem: async (
      cartId: number,
      productId: number,
      productVariantId: number | null,
    ) => {
      return db.transaction(async (tx) => {
        const whereClause = [
          eq(cartItems.cartId, cartId),
          eq(cartItems.productId, productId),
        ];
        whereClause.push(
          productVariantId
            ? eq(cartItems.productVariantId, productVariantId)
            : isNull(cartItems.productVariantId),
        );

        const [updated] = await tx
          .update(cartItems)
          .set({ quantity: sql`${cartItems.quantity} - 1` })
          .where(and(...whereClause, gt(cartItems.quantity, 1)))
          .returning({ id: cartItems.id });

        if (updated) {
          return;
        }

        return tx.delete(cartItems).where(and(...whereClause));
      });
    },
  },
};
