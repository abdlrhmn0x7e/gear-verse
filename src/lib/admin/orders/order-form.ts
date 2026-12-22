import z from "zod";
import {
  createFullOrderInputSchema,
  orderAddressEditSchema,
  type UpdateFullOrderInput,
} from "#lib/schemas/entities/order.ts";

const itemsSchema = z.array(
  createFullOrderInputSchema.shape.items.element.extend({
    productId: z.number().positive("Choose a product."),
    quantity: z.coerce.number<number>().positive("Enter 1 or more."),
  }),
);
const baseOrderFormSchema = createFullOrderInputSchema.extend({
  userId: z.number().positive("Choose a customer."),
  addressId: z.number().positive("Choose an address."),
});

// the server rejects an order without items, so say so before it's sent
export const createOrderFormSchema = baseOrderFormSchema.extend({
  items: itemsSchema.min(1, "Add at least one item to the order."),
});
export const editOrderFormSchema = baseOrderFormSchema.extend({
  addressEdit: orderAddressEditSchema.optional(),
  items: itemsSchema.min(
    1,
    "An order needs at least one item. Cancel the order instead.",
  ),
});
export type OrderFormValues = z.infer<typeof editOrderFormSchema>;

/** One line as the form holds it. An existing line keeps the `id` it was loaded with. */
export type OrderFormItem = {
  id?: number;
  productId: number;
  productVariantId: number | null;
  quantity: number | null | undefined;
};

/** The form's values before validation: what the fields hold. */
export type OrderFormInput = {
  paymentMethod: "COD" | "ONLINE";
  status: OrderFormValues["status"];
  userId: number;
  addressId: number;
  addressEdit?: OrderFormValues["addressEdit"];
  items: OrderFormItem[];
  trackingNumber?: string | null;
  createdAt?: Date;
};

/** A new order starts here, as legacy's form did. */
export function newOrderInput(): OrderFormInput {
  return {
    paymentMethod: "COD",
    status: "PENDING",
    userId: 0,
    addressId: 0,
    items: [],
  };
}

export const newOrderItem = (): OrderFormItem => ({
  productId: 0,
  quantity: 1,
  productVariantId: null,
});

/** Errors by field, as dotted paths: "userId", "items", "items.0.productId". */
export type OrderFormErrors = Record<string, string[]>;

export function validateOrderForm(
  values: OrderFormInput,
  editing: boolean,
):
  | { success: true; data: OrderFormValues }
  | { success: false; errors: OrderFormErrors } {
  const result = (
    editing ? editOrderFormSchema : createOrderFormSchema
  ).safeParse(values);
  if (result.success) return { success: true, data: result.data };

  const errors: OrderFormErrors = {};
  for (const issue of result.error.issues) {
    const path = issue.path.join(".");
    (errors[path] ??= []).push(issue.message);
  }
  return { success: false, errors };
}

function deepEqual(a: unknown, b: unknown): boolean {
  if (a instanceof Date && b instanceof Date)
    return a.getTime() === b.getTime();
  if (typeof a !== "object" || typeof b !== "object" || !a || !b) {
    return Object.is(a, b);
  }
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  return (
    keysA.length === keysB.length &&
    keysA.every((key) =>
      deepEqual(
        (a as Record<string, unknown>)[key],
        (b as Record<string, unknown>)[key],
      ),
    )
  );
}

/**
 * What an edit sends: the validated value of each field whose input differs from the one the form opened with, as
 * legacy's `getDirtyFields` did over react-hook-form's dirty fields. Items go whole when any line changed.
 */
export function changedFields(
  data: OrderFormValues,
  values: OrderFormInput,
  initial: OrderFormInput,
): Partial<OrderFormValues> {
  const changed: Partial<OrderFormValues> = {};
  for (const key of Object.keys(data) as (keyof OrderFormValues)[]) {
    if (!deepEqual(values[key], initial[key])) {
      Object.assign(changed, { [key]: data[key] });
    }
  }
  return changed;
}

/** The update procedure's input for an edit. */
export function editOrderPayload(
  id: number,
  changed: Partial<OrderFormValues>,
): UpdateFullOrderInput & { id: number } {
  return { id, ...changed };
}
