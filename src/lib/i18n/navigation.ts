import {
  getLocale,
  getTextDirection,
  localizeHref,
} from "#lib/paraglide/runtime.js";
import { routing, type Locale } from "./routing.ts";

/**
 * `localizeHref("/products")` is "/products" on an English page and "/ar/products" on an Arabic one; pass
 * `{ locale }` to link to a given language. `getLocale()` is the current page's locale, on the server and in the
 * browser. `getTextDirection(locale)` is "rtl" for Arabic.
 */
export { getLocale, getTextDirection, localizeHref };

/** Each language by its own name, so someone who can't read the current page still finds theirs. */
export const LOCALE_NAMES = {
  en: "English",
  ar: "العربية",
} satisfies Record<Locale, string>;

/** The language the switcher offers: the one the page isn't in. */
export function otherLocale(locale: Locale = getLocale()): Locale {
  return routing.locales.find((other) => other !== locale)!;
}

/**
 * The current page in `locale`, query kept: the language switcher's href. The link needs `data-sveltekit-reload`,
 * because `<html lang dir>` and every message are rendered for one locale.
 */
export function switchLocaleHref(url: URL, locale: Locale = otherLocale()) {
  return localizeHref(`${url.pathname}${url.search}`, { locale });
}
