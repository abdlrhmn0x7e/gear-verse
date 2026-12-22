import {
  bigint,
  check,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { users } from "./users";
import { addresses } from "./addresses";
import { relations, sql } from "drizzle-orm";
import { products, productVariants } from "./products";

export const orderPaymentMethodsEnum = pgEnum("order_payment_methods", [
  "COD",
  "ONLINE",
]);
export const orderStatusEnum = pgEnum("order_status", [
  "PENDING",
  "CONTACTED",
  "CONFIRMED",
  "SHIPPED",
  "DELIVERED",
  "REFUNDED",
  "CANCELLED",
]);

export const orders = pgTable(
  "orders",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),

    userId: bigint("user_id", { mode: "number" })
      .references(() => users.id)
      .notNull(),
    addressId: bigint("address_id", { mode: "number" })
      .notNull()
      .references(() => addresses.id),

    // Null for orders placed before checkout included a fixed shipping fee.
    shippingFee: integer("shipping_fee"),
    paymentMethod: orderPaymentMethodsEnum("payment_method").notNull(),
    status: orderStatusEnum("status").notNull().default("PENDING"),
    // the Aramex shipment number, set once the order ships
    trackingNumber: text("tracking_number"),
    // the Cairo days the status moved there; null on orders from before these were kept
    confirmedOn: date("confirmed_on"),
    deliveredOn: date("delivered_on"),

    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at")
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("orders_user_id_idx").on(table.userId),
    check("orders_shipping_fee_non_negative", sql`${table.shippingFee} >= 0`),
  ],
);
export const orderRelations = relations(orders, ({ one, many }) => ({
  user: one(users, {
    fields: [orders.userId],
    references: [users.id],
  }),
  address: one(addresses, {
    fields: [orders.addressId],
    references: [addresses.id],
  }),
  items: many(orderItems),
}));

export const orderItems = pgTable(
  "order_items",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),

    orderId: bigint("order_id", { mode: "number" })
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: bigint("product_id", { mode: "number" })
      .notNull()
      .references(() => products.id),
    productVariantId: bigint("product_variant_id", {
      mode: "number",
    }).references(() => productVariants.id),
    quantity: integer("quantity").notNull(),
    unitPrice: integer("unit_price"),
    // units not taken from stock at placement; the line holds quantity - this from inventory
    backorderedQuantity: integer("backordered_quantity").notNull().default(0),
    // set only on orders with backordered lines, to ship them apart; null follows the order's status
    status: orderStatusEnum("status"),
    // the day a line with its own status was delivered; null follows the order's
    deliveredOn: date("delivered_on"),

    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at")
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex("order_items_order_id_product_variant_id_unique").on(
      table.orderId,
      table.productVariantId,
    ),
    index("order_items_product_variant_id_idx").on(table.productVariantId),
    check("order_items_unit_price_non_negative", sql`${table.unitPrice} >= 0`),
    check(
      "order_items_backordered_quantity_range",
      sql`${table.backorderedQuantity} BETWEEN 0 AND ${table.quantity}`,
    ),
  ],
);
export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  product: one(products, {
    fields: [orderItems.productId],
    references: [products.id],
  }),
  productVariant: one(productVariants, {
    fields: [orderItems.productVariantId],
    references: [productVariants.id],
  }),
}));
