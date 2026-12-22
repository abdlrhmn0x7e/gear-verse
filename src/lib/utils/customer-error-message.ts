import type { Locale } from "#lib/i18n/routing.ts";
import { m } from "#lib/paraglide/messages.js";
import { getLocale } from "#lib/paraglide/runtime.js";

type ClientError = {
  message: string;
  data?: { code?: string; zodError?: unknown } | null;
};

/** bad requests carry a message meant for the customer (e.g. stock), anything else gets the fallback */
function getCustomerErrorMessage(error: ClientError, fallback: string) {
  return error.data?.code === "BAD_REQUEST" && !error.data.zodError
    ? error.message
    : fallback;
}

/**
 * The server writes its customer messages in English (carts data access, the checkout router). Each one it can send
 * from the cart and checkout matches a cart_serverErrors_* message, so a change to the wording there must change the
 * pattern here too; until it does, Arabic shows the fallback.
 */
const SERVER_ERRORS = [
  [
    /^This product is no longer available$/,
    m.cart_serverErrors_productUnavailable,
  ],
  [/^This product is out of stock$/, m.cart_serverErrors_productOutOfStock],
  [
    /^Only (?<stock>\d+) left in stock, and your cart already has them all$/,
    m.cart_serverErrors_cartHasAll,
  ],
  [
    /^Please choose one of your saved addresses$/,
    m.cart_serverErrors_chooseSavedAddress,
  ],
  [/^Cart is empty$/, m.cart_serverErrors_cartEmpty],
  [
    /^(?<title>.+) is no longer available, please remove it from your cart$/,
    m.cart_serverErrors_itemUnavailable,
  ],
  [
    /^Availability changed\. Refresh checkout and review your cart\.$/,
    m.cart_serverErrors_availabilityChanged,
  ],
  [
    /^Insufficient stock for (?<title>.+): only (?<stock>\d+) left$/,
    m.cart_serverErrors_itemShort,
  ],
  [
    /^Insufficient stock for (?<title>.+): it is out of stock$/,
    m.cart_serverErrors_itemOut,
  ],
] as const;

/** getCustomerErrorMessage in the visitor's language: English passes through, other locales translate what they know */
export function customerErrorMessage(
  error: ClientError,
  fallback: string,
  locale: Locale = getLocale(),
) {
  const message = getCustomerErrorMessage(error, fallback);
  if (locale === "en" || message === fallback) return message;

  for (const [pattern, translate] of SERVER_ERRORS) {
    const match = pattern.exec(message);
    if (!match) continue;
    const { groups } = match;
    return translate(
      {
        stock: groups?.stock ?? "",
        // a toast is plain text, so the isolate marks keep a Latin product name from flipping the Arabic around it
        title: `\u2068${groups?.title ?? ""}\u2069`,
      },
      { locale },
    );
  }
  return fallback;
}
