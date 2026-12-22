import type { OrderAddressEdit } from "#lib/schemas/entities/order.ts";
import {
  orderAddressChanges,
  orderAddressFields,
} from "../common/order-address";
import {
  sql,
  eq,
  lt,
  gt,
  gte,
  inArray,
  desc,
  and,
  or,
  ilike,
  isNull,
  type SQL,
} from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db, type Tx } from "#server/db/index.ts";
import {
  orderItems,
  productVariants,
  orders,
  addresses,
  productOptionValuesVariants,
  productOptions,
  productOptionValues,
  products,
  inventoryItems,
  media,
  users,
} from "#server/db/schema/index.ts";
import { orderedOptionValues } from "../common/cte";
import { orderTotal, shippingFeeForAddress } from "../common/shipping-fee";
import type { Pagination } from "../common/types";
import { cartLineKey } from "../common/merge-cart-lines";
import { statusDates } from "../common/status-dates";
import { backorderedAfterEdit, getStockDiff } from "../common/stock-diff";
import {
  getCurrentUnitPrices,
  orderLineUnitPrice,
  toPreviousUnitPrices,
  withUnitPrices,
} from "../common/unit-prices";

type InsertOrder = typeof orders.$inferInsert;
type InsertOrderItem = typeof orderItems.$inferInsert;

type UpdateOrder = Partial<InsertOrder>;
type UpdateOrderItem = Omit<InsertOrderItem, "orderId">;
type OrderStatus = NonNullable<InsertOrder["status"]>;
type StockLine = { productId: number; productVariantId?: number | null };

/** The store's calendar day, whatever clock the database runs on. */
const cairoToday = sql<string>`(now() at time zone 'Africa/Cairo')::date`;

const inventoryOf = (line: StockLine) =>
  and(
    eq(inventoryItems.productId, line.productId),
    line.productVariantId
      ? eq(inventoryItems.productVariantId, line.productVariantId)
      : isNull(inventoryItems.productVariantId),
  );

/**
 * What stock holds for each line, locked until the transaction ends so two orders can't take the same units. Rows are
 * locked in one order whatever the lines' order, so two edits of the same items can't wait on each other.
 */
async function lockStock(tx: Tx, lines: StockLine[]) {
  const byKey = new Map(lines.map((line) => [cartLineKey(line), line]));
  const stock = new Map<string, number>();
  for (const key of [...byKey.keys()].sort()) {
    const [inventory] = await tx
      .select({
        quantity: inventoryItems.quantity,
        comingSoon: products.comingSoon,
      })
      .from(inventoryItems)
      .innerJoin(products, eq(products.id, inventoryItems.productId))
      .where(inventoryOf(byKey.get(key)!))
      .for("update", { of: inventoryItems });
    // New units on an incoming shipment are reserved, even on manual orders.
    stock.set(key, inventory?.comingSoon ? 0 : (inventory?.quantity ?? 0));
  }
  return stock;
}

export type OrderListFilters = {
  search: string;
  status: OrderStatus;
  paymentMethod: "COD" | "ONLINE";
  placedSince: Date;
};

/**
 * The orders list's filters as SQL, shared by the list and its preset counts.
 * A search needs `addresses` and `users` joined.
 */
function orderListWhere(filters: Partial<OrderListFilters> = {}) {
  const where: SQL[] = [];
  const search = filters.search?.trim();
  if (search) {
    const pattern = `%${search}%`;
    const matches = [
      ilike(addresses.phoneNumber, pattern),
      ilike(addresses.fullName, pattern),
      ilike(users.name, pattern),
    ];
    const orderNumber = search.replace(/^#\s*/, "");
    if (/^\d+$/.test(orderNumber)) {
      matches.push(eq(orders.id, Number(orderNumber)));
    }
    where.push(or(...matches)!);
  }
  if (filters.status) {
    where.push(eq(orders.status, filters.status));
  }
  if (filters.paymentMethod) {
    where.push(eq(orders.paymentMethod, filters.paymentMethod));
  }
  if (filters.placedSince) {
    where.push(gte(orders.createdAt, filters.placedSince));
  }
  return where;
}

export const _orders = {
  queries: {
    findOwnership: async (id: number) => {
      return db
        .select({ userId: orders.userId, addressId: orders.addressId })
        .from(orders)
        .where(eq(orders.id, id))
        .limit(1)
        .then(([res]) => res);
    },

    getPage: async ({
      pageSize,
      cursor,
      filters,
    }: Pagination<OrderListFilters>) => {
      const whereClause = orderListWhere(filters);
      if (cursor) {
        whereClause.push(lt(orders.id, cursor));
      }

      const totalValueCTE = db.$with("total_value_cte").as(
        db
          .select({
            orderId: orders.id,
            totalValue: orderTotal.as("totalValue"),
            itemCount: sql<number>`coalesce(SUM(${orderItems.quantity}), 0)`
              .mapWith(Number)
              .as("itemCount"),
          })
          .from(orders)
          .leftJoin(orderItems, eq(orders.id, orderItems.orderId))
          .leftJoin(
            productVariants,
            eq(orderItems.productVariantId, productVariants.id),
          )
          .leftJoin(products, eq(orderItems.productId, products.id))
          .groupBy(orders.id),
      );

      return db
        .with(totalValueCTE)
        .select({
          id: orders.id,
          paymentMethod: orders.paymentMethod,
          status: orders.status,
          trackingNumber: orders.trackingNumber,
          totalValue: totalValueCTE.totalValue,
          itemCount: totalValueCTE.itemCount,
          customerName: sql<
            string | null
          >`coalesce(${addresses.fullName}, ${users.name})`,
          phoneNumber: addresses.phoneNumber,
          addressParts: {
            address: addresses.address,
            buildingNameOrNumber: addresses.buildingNameOrNumber,
            floor: addresses.floor,
            apartment: addresses.apartment,
            additionalDetails: addresses.additionalDetails,
            city: addresses.city,
            governorate: addresses.governorate,
          },
          createdAt: orders.createdAt,
        })
        .from(orders)
        .leftJoin(addresses, eq(orders.addressId, addresses.id))
        .leftJoin(users, eq(orders.userId, users.id))
        .leftJoin(totalValueCTE, eq(orders.id, totalValueCTE.orderId))
        .where(and(...whereClause))
        .orderBy(desc(orders.id))
        .limit(pageSize + 1);
    },

    /** How many orders each set of filters matches, in one scan. Searches aren't counted, so nothing is joined. */
    countMatching: async <K extends string>(
      views: Record<K, Partial<Omit<OrderListFilters, "search">>>,
    ) => {
      const columns = Object.fromEntries(
        Object.entries<Partial<OrderListFilters>>(views).map(
          ([key, filters]) => [
            key,
            sql<number>`count(*) filter (where ${and(...orderListWhere(filters)) ?? sql`true`})`.mapWith(
              Number,
            ),
          ],
        ),
      ) as Record<K, SQL<number>>;

      return db
        .select(columns)
        .from(orders)
        .then(([res]) => res!);
    },

    findById: async (id: number) => {
      type OrderItem = {
        id: number;
        quantity: number;
        productId: number;
        productVariantId: number;
      };

      const orderItemsJsonCTE = db.$with("order_items_cte").as(
        db
          .select({
            orderId: orderItems.orderId,
            json: sql<OrderItem[]>`
            jsonb_agg(
              jsonb_build_object(
                'id', ${orderItems.id},
                'quantity', ${orderItems.quantity},
                'productId', ${orderItems.productId},
                'productVariantId', ${orderItems.productVariantId}
              )
            )
          `.as("items"),
          })
          .from(orderItems)
          .where(eq(orderItems.orderId, id))
          .groupBy(orderItems.orderId),
      );

      return db
        .with(orderItemsJsonCTE)
        .select({
          status: orders.status,
          paymentMethod: orders.paymentMethod,
          trackingNumber: orders.trackingNumber,
          userId: orders.userId,
          addressId: orders.addressId,
          shippingFee: orders.shippingFee,
          address: orderAddressFields,
          items: orderItemsJsonCTE.json,
        })
        .from(orders)
        .where(eq(orders.id, id))
        .innerJoin(addresses, eq(orders.addressId, addresses.id))
        .leftJoin(orderItemsJsonCTE, eq(orders.id, orderItemsJsonCTE.orderId))
        .limit(1)
        .then(([res]) => res);
    },

    findDetailsById: async (id: number) => {
      const variantValues = db
        .select({
          productVariantId: productOptionValuesVariants.productVariantId,
          json: orderedOptionValues.as("values"),
        })
        .from(productOptionValues)
        .leftJoin(
          productOptionValuesVariants,
          eq(
            productOptionValues.id,
            productOptionValuesVariants.productOptionValueId,
          ),
        )
        .leftJoin(
          productOptions,
          eq(productOptionValues.productOptionId, productOptions.id),
        )
        .groupBy(productOptionValuesVariants.productVariantId)
        .as("variant_option_values");

      const variantsInventory = alias(inventoryItems, "variants_inventory");
      const productsInventory = alias(inventoryItems, "products_inventory");
      const productThumbnail = alias(media, "product_thumbnail");
      const variantThumbnail = alias(media, "variant_thumbnail");

      // every order line, with or without a variant
      const items = db
        .select({
          id: sql<number>`${orderItems.id}`.as("order_item_id"),
          orderId: sql<number>`${orderItems.orderId}`.as("order_item_order_id"),
          productId: sql<number>`${orderItems.productId}`.as(
            "order_item_product_id",
          ),
          productVariantId: sql<
            number | null
          >`${orderItems.productVariantId}`.as("order_item_product_variant_id"),
          quantity: orderItems.quantity,
          backorderedQuantity: orderItems.backorderedQuantity,
          status: orderItems.status,
          title: products.title,
          summary: products.summary,
          price: sql<number>`${orderLineUnitPrice}`.as("price"),
          stock:
            sql`coalesce(${variantsInventory.quantity}, ${productsInventory.quantity})`.as(
              "stock",
            ),
          thumbnailUrl:
            sql`coalesce(${variantThumbnail.url}, ${productThumbnail.url})`.as(
              "thumbnailUrl",
            ),
          values: variantValues.json,
        })
        .from(orderItems)
        .leftJoin(products, eq(orderItems.productId, products.id))
        .leftJoin(
          productVariants,
          eq(orderItems.productVariantId, productVariants.id),
        )
        .leftJoin(
          variantValues,
          eq(orderItems.productVariantId, variantValues.productVariantId),
        )
        .leftJoin(
          variantsInventory,
          and(
            eq(variantsInventory.productId, orderItems.productId),
            eq(variantsInventory.productVariantId, orderItems.productVariantId),
          ),
        )
        .leftJoin(
          productsInventory,
          and(
            eq(productsInventory.productId, orderItems.productId),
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
        .where(eq(orderItems.orderId, id))
        .as("items");

      type OrderItem = {
        id: number;
        productId: number;
        productVariantId: number | null;
        quantity: number;
        backorderedQuantity: number;
        status: OrderStatus | null;
        stock: number | null;
        title: string;
        price: number;
        summary: string;
        thumbnailUrl: string | null;
        values: string[] | null;
      };

      const itemsJson = db
        .select({
          orderId: items.orderId,
          json: sql<OrderItem[]>`
            jsonb_agg(
              jsonb_build_object(
                'id', ${items.id},
                'productId', ${items.productId},
                'productVariantId', ${items.productVariantId},
                'quantity', ${items.quantity},
                'backorderedQuantity', ${items.backorderedQuantity},
                'status', ${items.status},
                'stock', ${items.stock},
                'title', ${items.title},
                'summary', ${items.summary},
                'price', ${items.price},
                'thumbnailUrl', ${items.thumbnailUrl},
                'values', ${items.values}
              )
              order by ${items.id} desc
            )
          `.as("items"),
        })
        .from(items)
        .groupBy(items.orderId)
        .as("order_items_json");

      return db
        .select({
          id: orders.id,
          paymentMethod: orders.paymentMethod,
          status: orders.status,
          trackingNumber: orders.trackingNumber,
          shippingFee: orders.shippingFee,
          confirmedOn: orders.confirmedOn,
          deliveredOn: orders.deliveredOn,
          createdAt: orders.createdAt,
          updatedAt: orders.updatedAt,
          address: {
            fullName: addresses.fullName,
            phoneNumber: addresses.phoneNumber,
            address: addresses.address,
            buildingNameOrNumber: addresses.buildingNameOrNumber,
            floor: addresses.floor,
            apartment: addresses.apartment,
            additionalDetails: addresses.additionalDetails,
            city: addresses.city,
            governorate: addresses.governorate,
            latitude: addresses.latitude,
            longitude: addresses.longitude,
          },
          user: {
            id: users.id,
            name: users.name,
            email: users.email,
            image: users.image,
            isAnonymous: users.isAnonymous,
            orderCount:
              // the outer row is also `orders`, so the inner one needs its own name
              sql<number>`(select count(*) from ${orders} as customer_orders where customer_orders.user_id = ${orders.userId})`.mapWith(
                Number,
              ),
          },
          items: sql<OrderItem[]>`coalesce(${itemsJson.json}, '[]'::jsonb)`,
        })
        .from(orders)
        .leftJoin(users, eq(orders.userId, users.id))
        .leftJoin(addresses, eq(orders.addressId, addresses.id))
        .leftJoin(itemsJson, eq(orders.id, itemsJson.orderId))
        .where(eq(orders.id, id))
        .limit(1)
        .then(([res]) => res);
    },

    getCount: async () => {
      return db.$count(orders, eq(orders.status, "PENDING"));
    },
  },

  mutations: {
    create: async (
      orderInput: InsertOrder,
      itemsInput: Omit<InsertOrderItem, "orderId">[],
    ) => {
      return db.transaction(async (tx) => {
        const [order] = await tx
          .insert(orders)
          .values({
            ...orderInput,
            // a backdated order was confirmed or delivered on a day only the admin knows
            ...(!orderInput.createdAt &&
              statusDates(undefined, orderInput.status, cairoToday)),
            shippingFee: await shippingFeeForAddress(tx, orderInput.addressId),
          })
          .returning({ id: orders.id });

        if (!order) {
          throw new Error("Failed to create order");
        }

        // each line takes what stock holds and backorders the rest
        const stock = await lockStock(tx, itemsInput);
        const placed = itemsInput.map((item) => ({
          ...item,
          backorderedQuantity: backorderedAfterEdit(
            undefined,
            item.quantity,
            stock.get(cartLineKey(item)) ?? 0,
          ),
        }));

        if (placed.length > 0) {
          const prices = await getCurrentUnitPrices(tx, placed);
          await tx.insert(orderItems).values(
            withUnitPrices(placed, prices).map((item) => ({
              ...item,
              orderId: order.id,
            })),
          );
        }

        for (const item of placed) {
          await tx
            .update(inventoryItems)
            .set({
              quantity: sql`${inventoryItems.quantity} - ${item.quantity - item.backorderedQuantity}`,
            })
            .where(inventoryOf(item));
        }

        return order;
      });
    },

    update: async (
      id: number,
      orderInput?: UpdateOrder,
      itemsInput?: UpdateOrderItem[],
      addressEdit?: OrderAddressEdit,
    ) => {
      return db.transaction(async (tx) => {
        const old = await tx
          .select({
            status: orders.status,
            userId: orders.userId,
            addressId: orders.addressId,
            shippingFee: orders.shippingFee,
          })
          .from(orders)
          .where(eq(orders.id, id))
          .for("update")
          .limit(1)
          .then(([res]) => res);

        if (!old) {
          throw new Error("This order does not exist");
        }

        const dates = statusDates(old.status, orderInput?.status, cairoToday);
        if (addressEdit) {
          const changes = await orderAddressChanges(
            tx,
            old,
            orderInput?.userId ?? old.userId,
            addressEdit,
          );
          await tx
            .update(orders)
            .set({ ...orderInput, ...changes, ...dates })
            .where(eq(orders.id, id));
        } else if (orderInput && Object.keys(orderInput).length > 0) {
          const newAddress = orderInput.addressId;
          const changesDestination =
            newAddress !== undefined &&
            newAddress !== old.addressId &&
            old.shippingFee !== null;
          const changes = changesDestination
            ? {
                ...orderInput,
                shippingFee: await shippingFeeForAddress(tx, newAddress),
              }
            : orderInput;
          await tx
            .update(orders)
            .set({ ...changes, ...dates })
            .where(eq(orders.id, id));
        }

        // the form only sends dirty fields, so a missing status means unchanged
        const wasCancelled = old.status === "CANCELLED";
        const isCancelled = (orderInput?.status ?? old.status) === "CANCELLED";

        // if the order is being cancelled, restock the items
        if (!wasCancelled && isCancelled) {
          const oldItems = await tx
            .select({
              productId: orderItems.productId,
              productVariantId: orderItems.productVariantId,
              // only the units taken from stock, backordered ones never were
              quantity: sql<number>`${orderItems.quantity} - ${orderItems.backorderedQuantity}`,
            })
            .from(orderItems)
            .where(eq(orderItems.orderId, id));
          for (const item of oldItems) {
            const preds = [eq(inventoryItems.productId, item.productId)];
            if (item.productVariantId) {
              preds.push(
                eq(inventoryItems.productVariantId, item.productVariantId),
              );
            } else {
              preds.push(isNull(inventoryItems.productVariantId));
            }

            await tx
              .update(inventoryItems)
              .set({
                quantity: sql`${inventoryItems.quantity} + (${item.quantity})`,
              })
              .where(and(...preds));
          }
        }

        // if the items are being from cancelled, adjust the stock accordingly
        // this probably could be nicer but who cares meh
        if (wasCancelled && !isCancelled) {
          const oldItems = await tx
            .select({
              productId: orderItems.productId,
              productVariantId: orderItems.productVariantId,
              // only the units taken from stock, backordered ones never were
              quantity: sql<number>`${orderItems.quantity} - ${orderItems.backorderedQuantity}`,
            })
            .from(orderItems)
            .where(eq(orderItems.orderId, id));

          for (const item of oldItems) {
            const preds = [eq(inventoryItems.productId, item.productId)];
            if (item.productVariantId) {
              preds.push(
                eq(inventoryItems.productVariantId, item.productVariantId),
              );
            } else {
              preds.push(isNull(inventoryItems.productVariantId));
            }

            await tx
              .update(inventoryItems)
              .set({
                quantity: sql`${inventoryItems.quantity} - (${item.quantity})`,
              })
              .where(and(...preds));
          }
        }

        if (itemsInput && itemsInput.length > 0) {
          // delete the old items
          const deleted = await tx
            .delete(orderItems)
            .where(eq(orderItems.orderId, id))
            .returning({
              quantity: orderItems.quantity,
              productId: orderItems.productId,
              productVariantId: orderItems.productVariantId,
              unitPrice: orderItems.unitPrice,
              backorderedQuantity: orderItems.backorderedQuantity,
              status: orderItems.status,
              deliveredOn: orderItems.deliveredOn,
            });
          const previousLines = new Map(
            deleted.map((line) => [cartLineKey(line), line]),
          );

          // create the new items. lines already on the order keep the price
          // they were ordered at, added lines get the current price. a lowered
          // quantity drops backordered units before held ones, so we source
          // less instead of releasing stock we have; added units take what
          // stock holds and backorder the rest
          // the removed lines' rows too: their units go back further down
          const stock = await lockStock(tx, [...deleted, ...itemsInput]);
          const prices = await getCurrentUnitPrices(tx, itemsInput);
          const lines = withUnitPrices(
            itemsInput,
            prices,
            toPreviousUnitPrices(deleted),
          ).map((item) => ({
            ...item,
            orderId: id,
            backorderedQuantity: backorderedAfterEdit(
              previousLines.get(cartLineKey(item)),
              item.quantity,
              stock.get(cartLineKey(item)) ?? 0,
            ),
          }));
          // lines keep their own status only while the order still has a backordered line
          const splits = lines.some((line) => line.backorderedQuantity > 0);
          const created = await tx
            .insert(orderItems)
            .values(
              lines.map((line) => {
                const previous = previousLines.get(cartLineKey(line));
                return {
                  ...line,
                  status: splits ? (previous?.status ?? null) : null,
                  deliveredOn: splits ? (previous?.deliveredOn ?? null) : null,
                };
              }),
            )
            .returning({
              quantity: orderItems.quantity,
              productId: orderItems.productId,
              productVariantId: orderItems.productVariantId,
              backorderedQuantity: orderItems.backorderedQuantity,
            });

          // a cancelled order holds no stock, so its items don't move it.
          // positive quantities go back to stock, negative ones are taken out
          const stockDiff = isCancelled ? [] : getStockDiff(deleted, created);
          for (const line of stockDiff) {
            const preds = [eq(inventoryItems.productId, line.productId)];
            if (line.productVariantId) {
              preds.push(
                eq(inventoryItems.productVariantId, line.productVariantId),
              );
            } else {
              preds.push(isNull(inventoryItems.productVariantId));
            }

            await tx
              .update(inventoryItems)
              .set({
                quantity: sql`${inventoryItems.quantity} + (${line.quantity})`,
              })
              .where(and(...preds));
          }
        }

        return { id };
      });
    },

    /** Sets one line's own status, only on an order with a backordered line. Undefined when there's no such line. */
    setItemStatus: async (itemId: number, status: OrderStatus | null) => {
      const backordered = alias(orderItems, "backordered");
      return db
        .update(orderItems)
        .set({
          status,
          deliveredOn: status === "DELIVERED" ? cairoToday : null,
        })
        .where(
          and(
            eq(orderItems.id, itemId),
            inArray(
              orderItems.orderId,
              db
                .select({ orderId: backordered.orderId })
                .from(backordered)
                .where(gt(backordered.backorderedQuantity, 0)),
            ),
          ),
        )
        .returning({ id: orderItems.id, productId: orderItems.productId })
        .then(([res]) => res);
    },

    moveOwnership: async (oldUserId: number, newUserId: number) => {
      return db
        .update(orders)
        .set({ userId: newUserId })
        .where(eq(orders.userId, oldUserId))
        .returning({ id: orders.id })
        .then(([res]) => res);
    },

    delete: async (id: number) => {
      return db.transaction(async (tx) => {
        const order = await tx
          .select({ status: orders.status })
          .from(orders)
          .where(eq(orders.id, id))
          .limit(1)
          .then(([res]) => res);

        const deleted = await tx
          .delete(orderItems)
          .where(eq(orderItems.orderId, id))
          .returning({
            productId: orderItems.productId,
            productVariantId: orderItems.productVariantId,
            quantity: orderItems.quantity,
            backorderedQuantity: orderItems.backorderedQuantity,
          });

        // a cancelled order was already restocked when it was cancelled
        const toRestock = order?.status === "CANCELLED" ? [] : deleted;
        for (const item of toRestock) {
          const preds = [eq(inventoryItems.productId, item.productId)];
          if (item.productVariantId) {
            preds.push(
              eq(inventoryItems.productVariantId, item.productVariantId),
            );
          } else {
            preds.push(isNull(inventoryItems.productVariantId));
          }

          await tx
            .update(inventoryItems)
            .set({
              quantity: sql`${inventoryItems.quantity} + ${item.quantity - item.backorderedQuantity}`,
            })
            .where(and(...preds));
        }

        await tx
          .delete(orders)
          .where(eq(orders.id, id))
          .returning({ id: orders.id })
          .then(([res]) => res);

        return deleted;
      });
    },
  },
};
