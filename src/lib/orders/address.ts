import type { AddressGovernoratesEnum } from "#lib/schemas/entities/address.ts";
import type { OrderStatus } from "#lib/schemas/entities/order.ts";
import { SHIPPING_RATES } from "#lib/shipping-rates.ts";

export const awaitingConfirmation = ["PENDING", "CONTACTED"] as const;

export function canEditDeliveryAddress(
  status: OrderStatus,
  items: readonly { status: OrderStatus | null }[],
) {
  // A split shipment can be confirmed before the rest of the order.
  return (
    awaitingConfirmation.some((value) => status === value) &&
    items.every((item) => item.status === null)
  );
}

export function editedShippingFee(
  fee: number | null,
  previous: AddressGovernoratesEnum,
  next: AddressGovernoratesEnum,
) {
  return fee === null || previous === next ? fee : SHIPPING_RATES[next];
}
