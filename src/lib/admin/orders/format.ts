import { formatStreetLine } from "#lib/address.ts";

/** A tel: link that keeps the leading plus of an international number. */
export function telLink(phone: string) {
  const trimmed = phone.trim();
  const digits = trimmed.replace(/\D/g, "");
  return `tel:${trimmed.startsWith("+") ? "+" : ""}${digits}`;
}

/** "KAFR_EL_SHEIKH" → "Kafr El Sheikh". */
export function formatGovernorate(governorate: string) {
  return governorate
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/** "12 Tahrir St, Building 4, Floor 2, Apt 6, Nasr City, Cairo, next to the bank": a delivery address on one line, for couriers and copying. */
export function formatAddressLine(
  address:
    | (Parameters<typeof formatStreetLine>[0] & {
        city: string;
        governorate: string;
        additionalDetails?: string | null;
      })
    | null
    | undefined,
) {
  if (!address) return "";
  return [
    formatStreetLine(address),
    address.city,
    formatGovernorate(address.governorate),
    address.additionalDetails ?? "",
  ]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(", ");
}
