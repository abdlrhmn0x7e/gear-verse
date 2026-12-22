import { orderReviewProducts } from "../common/order-review-products";
import { canEditDeliveryAddress } from "#lib/orders/address.ts";
import type { OrderAddressEdit } from "#lib/schemas/entities/order.ts";
import {
  orderAddressChanges,
  orderAddressFields,
} from "../common/order-address";
import { and, desc, eq, inArray, isNull, lt, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { AppError } from "#lib/errors/app-error.ts";
import { SHIPPING_RATES } from "#lib/shipping-rates.ts";
import { db } from "#server/db/index.ts";
import {
  addresses,
  cartItems,
  orderItems,
  orders,
  productVariants,
  inventoryItems,
  productOptionValuesVariants,
  productOptions,
  productOptionValues,
  products,
  media,
} from "#server/db/schema/index.ts";
import { orderedOptionValues } from "../common/cte";
import { orderTotal, shippingFeeForAddress } from "../common/shipping-fee";
import type { Pagination } from "../common/types";
import {
  getCurrentUnitPrices,
  orderLineUnitPrice,
  withUnitPrices,
} from "../common/unit-prices";

type NewOrder = typeof orders.$inferInsert;
type NewAddress = Omit<typeof addresses.$inferInsert, "userId">;
type NewOrderItem = typeof orderItems.$inferInsert;

export const _orders = {
  queries: {
    orderReviewProducts,
    getPage: async ({
      cursor,
      pageSize,
      userId,
    }: Pagination & { userId: number }) => {
      const whereClause = [eq(orders.userId, userId)];
      if (cursor) {
        whereClause.push(lt(orders.id, cursor));
      }

      const productThumbnail = alias(media, "product_thumbnail");
      const variantThumbnail = alias(media, "variant_thumbnail");

      return db
        .select({
          id: orders.id,
          paymentMethod: orders.paymentMethod,
          status: orders.status,
          trackingNumber: orders.trackingNumber,
          shippingFee: orders.shippingFee,
          totalPrice: orderTotal,
          itemCount:
            sql<number>`coalesce(SUM(${orderItems.quantity}), 0)`.mapWith(
              Number,
            ),
          items: sql<{ title: string; thumbnailUrl: string | null }[]>`
            coalesce(
              jsonb_agg(
                jsonb_build_object(
                  'title', ${products.title},
                  'thumbnailUrl', coalesce(${variantThumbnail.url}, ${productThumbnail.url})
                )
                order by ${orderItems.id}
              ) filter (where ${orderItems.id} is not null),
              '[]'::jsonb
            )
          `,
          createdAt: orders.createdAt,
          updatedAt: orders.updatedAt,
        })
        .from(orders)
        .leftJoin(orderItems, eq(orders.id, orderItems.orderId))
        .leftJoin(
          productVariants,
          eq(orderItems.productVariantId, productVariants.id),
        )
        .leftJoin(products, eq(orderItems.productId, products.id))
        .leftJoin(
          productThumbnail,
          eq(products.thumbnailMediaId, productThumbnail.id),
        )
        .leftJoin(
          variantThumbnail,
          eq(productVariants.thumbnailMediaId, variantThumbnail.id),
        )
        .where(and(...whereClause))
        .limit(pageSize)
        .orderBy(desc(orders.id))
        .groupBy(orders.id);
    },

    findById: async (id: number, userId: number) => {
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
          id: sql<number>`${orderItems.id}`.as("order_item_id"),
          orderId: sql<number>`${orderItems.orderId}`.as("order_item_order_id"),

          quantity: orderItems.quantity,
          backorderedQuantity: orderItems.backorderedQuantity,
          status: orderItems.status,
          productId: sql<number>`${products.id}`.as("order_item_product_id"),
          title: products.title,
          summary: products.summary,

          productVariantId: sql<number>`${productVariants.id}`.as(
            "order_item_product_variant_id",
          ),
          values: variantValues.values,

          price: sql`${orderLineUnitPrice}`.as("price"),
          thumbnailUrl:
            sql`coalesce(${variantThumbnail.url}, ${productThumbnail.url})`.as(
              "thumbnailUrl",
            ),

          stock:
            sql`coalesce(${variantsInventory.quantity}, ${productsInventory.quantity})`.as(
              "stock",
            ),
        })
        .from(orderItems)
        .leftJoin(products, eq(orderItems.productId, products.id))
        .leftJoin(
          productVariants,
          and(
            eq(products.id, productVariants.productId),
            eq(orderItems.productVariantId, productVariants.id),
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
        .orderBy(desc(orderItems.id))
        .as("items");

      type OrderItem = {
        id: number;

        productId: number;
        title: string;
        summary: string;

        productVariantId: number | null;

        quantity: number;
        backorderedQuantity: number;
        /** set when this line ships apart from the rest of the order */
        status: NonNullable<NewOrder["status"]> | null;
        stock: number;

        price: number;
        thumbnailUrl: string;

        values: string[] | null;
      };

      const itemsJson = db
        .select({
          orderId: items.orderId,
          json: sql<OrderItem[]>`
            jsonb_agg(
              jsonb_build_object(
                'id', ${items.id},
                'quantity', ${items.quantity},
                'backorderedQuantity', ${items.backorderedQuantity},
                'status', ${items.status},
                'productId', ${items.productId},
                'productVariantId', ${items.productVariantId},
                'stock', ${items.stock},
                'title', ${items.title},
                'summary', ${items.summary},
                'price', ${items.price},
                'thumbnailUrl', ${items.thumbnailUrl},
                'values', ${items.values}
              )
            )
        `.as("json"),
        })
        .from(items)
        .groupBy(items.orderId)
        .as("items_json");

      return db
        .select({
          id: orders.id,
          paymentMethod: orders.paymentMethod,
          status: orders.status,
          trackingNumber: orders.trackingNumber,
          shippingFee: orders.shippingFee,
          createdAt: orders.createdAt,
          updatedAt: orders.updatedAt,

          items: itemsJson.json,
          address: orderAddressFields,
        })
        .from(orders)
        .leftJoin(itemsJson, eq(orders.id, itemsJson.orderId))
        .leftJoin(addresses, eq(orders.addressId, addresses.id))
        .where(and(eq(orders.id, id), eq(orders.userId, userId)))
        .limit(1)
        .then(([res]) => res);
    },
  },

  mutations: {
    editAddress: async (id: number, userId: number, edit: OrderAddressEdit) =>
      db.transaction(async (tx) => {
        const [order] = await tx
          .select({
            status: orders.status,
            addressId: orders.addressId,
            shippingFee: orders.shippingFee,
          })
          .from(orders)
          .where(and(eq(orders.id, id), eq(orders.userId, userId)))
          .for("update");
        if (!order) throw new AppError("Order not found", "NOT_FOUND");

        const items = await tx
          .select({ status: orderItems.status })
          .from(orderItems)
          .where(eq(orderItems.orderId, id))
          .for("update");
        if (!canEditDeliveryAddress(order.status, items)) {
          throw new AppError("This order can no longer be edited.", "CONFLICT");
        }
        const changes = await orderAddressChanges(tx, order, userId, edit);
        await tx.update(orders).set(changes).where(eq(orders.id, id));
      }),

    create: async (
      {
        address,
        ...input
      }: Omit<NewOrder, "addressId"> & { address: number | NewAddress },
      items: (Omit<NewOrderItem, "orderId"> & {
        /** only for lines already short at the stock check; other lines must be fully in stock */
        allowBackorder?: boolean;
        comingSoon: boolean;
      })[],
      cartId: number,
    ) => {
      return db.transaction(async (tx) => {
        // A product can be marked coming soon after the router reads the cart.
        // Hold the status steady until checkout commits, including for backorders.
        const lines = await tx
          .select({ id: products.id, comingSoon: products.comingSoon })
          .from(products)
          .where(
            inArray(
              products.id,
              items.map((item) => item.productId),
            ),
          )
          .for("share");
        const incoming = new Map(
          lines.map((line) => [line.id, line.comingSoon]),
        );
        if (
          items.some((item) => incoming.get(item.productId) !== item.comingSoon)
        ) {
          throw new AppError(
            "Availability changed. Refresh checkout and review your cart.",
            "BAD_REQUEST",
          );
        }

        // a first-time customer's address is saved with the order, or not at all
        const addressId =
          typeof address === "number"
            ? address
            : await tx
                .insert(addresses)
                .values({ ...address, userId: input.userId })
                .returning({ id: addresses.id })
                .then(([res]) => res?.id);
        if (!addressId) {
          throw new Error("Failed to create address");
        }

        const shippingFee =
          typeof address === "number"
            ? await shippingFeeForAddress(tx, addressId)
            : SHIPPING_RATES[address.governorate];
        const [order] = await tx
          .insert(orders)
          .values({ ...input, addressId, shippingFee })
          .returning({ id: orders.id });
        if (!order) {
          throw new Error("Failed to create order");
        }

        // take each line's units from stock; a backorder line takes what is
        // there and sources the rest, any other line must be fully in stock
        // (the inventory check constraint rejects the order otherwise)
        const placed = [];
        for (const { allowBackorder, comingSoon, ...item } of items) {
          // Every reservation belongs to the incoming shipment, even if local stock is positive.
          if (comingSoon) {
            placed.push({ ...item, backorderedQuantity: item.quantity });
            continue;
          }
          const inventoryWhere = and(
            eq(inventoryItems.productId, item.productId),
            item.productVariantId
              ? eq(inventoryItems.productVariantId, item.productVariantId)
              : isNull(inventoryItems.productVariantId),
          );
          const [inventory] = await tx
            .select({ quantity: inventoryItems.quantity })
            .from(inventoryItems)
            .where(inventoryWhere)
            .for("update");

          const taken = allowBackorder
            ? Math.min(Math.max(inventory?.quantity ?? 0, 0), item.quantity)
            : item.quantity;
          await tx
            .update(inventoryItems)
            .set({ quantity: sql`${inventoryItems.quantity} - ${taken}` })
            .where(inventoryWhere);

          placed.push({ ...item, backorderedQuantity: item.quantity - taken });
        }

        // create order items at the current price
        const prices = await getCurrentUnitPrices(tx, placed);
        const newOrderItems = await tx
          .insert(orderItems)
          .values(
            withUnitPrices(placed, prices).map((item) => ({
              ...item,
              orderId: order.id,
            })),
          )
          .returning({ id: orderItems.id });
        if (!newOrderItems) {
          throw new Error("Failed to create order items");
        }

        // clear the cart
        await tx.delete(cartItems).where(eq(cartItems.cartId, cartId));

        return order;
      });
    },
  },
};
