import { AppError } from "#lib/errors/app-error.ts";
import { editedShippingFee } from "#lib/orders/address.ts";
import type { OrderAddressEdit } from "#lib/schemas/entities/order.ts";
import type { Tx } from "#server/db/index.ts";
import { addresses } from "#server/db/schema/index.ts";
import { eq } from "drizzle-orm";

export const orderAddressFields = {
  id: addresses.id,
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
};

/** Call with the order locked. Preserve other orders and the customer's saved addresses. */
export async function orderAddressChanges(
  tx: Tx,
  order: { addressId: number; shippingFee: number | null },
  userId: number,
  { expectedAddressId, address }: OrderAddressEdit,
) {
  if (order.addressId !== expectedAddressId) {
    throw new AppError(
      "This address has changed. Reopen the order to edit it.",
      "CONFLICT",
    );
  }
  const [previous] = await tx
    .select({ governorate: addresses.governorate })
    .from(addresses)
    .where(eq(addresses.id, order.addressId));
  // The existing soft-delete flag keeps order-only addresses out of address pickers.
  const [created] = await tx
    .insert(addresses)
    .values({ ...address, userId, deletedAt: new Date() })
    .returning({ id: addresses.id });
  return {
    addressId: created.id,
    shippingFee: editedShippingFee(
      order.shippingFee,
      previous.governorate,
      address.governorate,
    ),
  };
}
