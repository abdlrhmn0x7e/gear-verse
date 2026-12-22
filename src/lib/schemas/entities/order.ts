import z from "zod";
import { createAddressInputSchema } from "./address";

export const orderStatusEnum = z.enum([
  "PENDING",
  "CONTACTED",
  "CONFIRMED",
  "SHIPPED",
  "DELIVERED",
  "REFUNDED",
  "CANCELLED",
]);
export type OrderStatus = z.infer<typeof orderStatusEnum>;

/** What one line of a backordered order can be set to on its own, e.g. the in-stock lines shipped ahead. */
export const orderItemStatusEnum = orderStatusEnum.extract([
  "CONFIRMED",
  "SHIPPED",
  "DELIVERED",
]);
export type OrderItemStatus = z.infer<typeof orderItemStatusEnum>;

export const setOrderItemStatusInputSchema = z.object({
  id: z.number().positive(),
  /** null makes the line follow the order's status again */
  status: orderItemStatusEnum.nullable(),
});
export type SetOrderItemStatusInput = z.infer<
  typeof setOrderItemStatusInputSchema
>;

export const orderEntitySchema = z.object({
  id: z.number("ID must be a number").nonnegative("ID must be positive"),

  paymentMethod: z.enum(["COD", "ONLINE"]),
  status: orderStatusEnum,
  trackingNumber: z
    .string()
    .trim()
    .max(64, "Tracking number is too long")
    .nullish(),
  userId: z
    .number("User ID must be a number")
    .positive("User ID must be positive"),
  addressId: z
    .number("Address ID must be a number")
    .positive("Address is required"),

  createdAt: z.coerce.date<Date>("Created at must be a date"),
  updatedAt: z.coerce.date<Date>("Updated at must be a date"),
});
export type Order = z.infer<typeof orderEntitySchema>;

export const createOrderInputSchema = orderEntitySchema
  .omit({
    id: true,
    updatedAt: true,
  })
  .extend({
    /** Backdates an order taken outside the store; left out, it's now. */
    createdAt: orderEntitySchema.shape.createdAt.optional(),
  });
export type CreateOrderInput = z.infer<typeof createOrderInputSchema>;

export const updateOrderInputSchema = orderEntitySchema
  .omit({
    createdAt: true,
    updatedAt: true,
  })
  .partial();
export type UpdateOrderInput = z.infer<typeof updateOrderInputSchema>;

export const orderItemEntitySchema = z.object({
  id: z
    .number("ID must be a number")
    .positive("ID is required and must be positive"),

  orderId: z
    .number("Order ID must be a number")
    .positive("Order ID must be positive"),
  productId: z
    .number("Product ID must be a number")
    .positive("Product ID must be positive"),
  productVariantId: z
    .number("Product variant ID must be a number")
    .positive("Product variant ID must be positive")
    .nullable(),
  quantity: z.coerce
    .number<number>("Quantity must be a number")
    .positive("Quantity must be positive"),

  createdAt: z.coerce.date("Created at must be a date"),
  updatedAt: z.coerce.date("Updated at must be a date"),
});
export type OrderItem = z.infer<typeof orderItemEntitySchema>;

export const createOrderItemInputSchema = orderItemEntitySchema.omit({
  id: true,
  orderId: true,
  createdAt: true,
  updatedAt: true,
});
export type CreateOrderItemInput = z.infer<typeof createOrderItemInputSchema>;

export const createFullOrderInputSchema = createOrderInputSchema.extend({
  items: z.array(createOrderItemInputSchema),
});
export type CreateFullOrderInput = z.infer<typeof createFullOrderInputSchema>;

export const orderAddressEditSchema = z.object({
  expectedAddressId: z.number().int().positive(),
  address: createAddressInputSchema,
});
export type OrderAddressEdit = z.infer<typeof orderAddressEditSchema>;

export const updateFullOrderInputSchema = createFullOrderInputSchema
  .omit({ createdAt: true })
  .extend({ addressEdit: orderAddressEditSchema })
  .partial();
export type UpdateFullOrderInput = z.infer<typeof updateFullOrderInputSchema>;
