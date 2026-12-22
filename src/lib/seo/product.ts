import type { Locale } from "#lib/i18n/routing.ts";
import { m } from "#lib/paraglide/messages.js";
import { getLocale } from "#lib/paraglide/runtime.js";
import { formatCurrency } from "#lib/utils/format-currency.ts";

const DESCRIPTION_LENGTH = 160;
const TITLE_LENGTH = 60;

/**
 * The longest of "{title}: Price in Egypt | Gear Verse", "{title}: Price in
 * Egypt" and "{title}" (or their Arabic twins) that fits Google's ~60
 * characters, so a long product name keeps its own words instead of being cut
 * mid-name. Names stay in Latin script: Egyptians search with the English
 * product name plus Arabic words.
 */
export function productPageTitle(title: string, locale: Locale = getLocale()) {
  const name = title.replace(/\s+/g, " ").trim();
  const candidates = [
    m.products_metadata_productTitle({ title: name }, { locale }),
    m.products_metadata_productTitleShort({ title: name }, { locale }),
  ];
  return candidates.find((c) => c.length <= TITLE_LENGTH) ?? name;
}

/** The summary is one feature per line: "8K Polling Rate\n75% Layout" → "8K Polling Rate, 75% Layout". */
export function joinSummary(summary: string) {
  return summary
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .join(", ");
}

/**
 * "Buy the {title} by {brand} in Egypt for {price}. {summary}. Cash on
 * delivery across Egypt." (or its Arabic twin), dropping summary features from
 * the end until it fits in about 160 characters. A coming soon product isn't
 * for sale yet, so its lead says that instead of "Buy".
 */
export function productMetaDescription({
  title,
  brand,
  price,
  summary,
  comingSoon,
  locale = getLocale(),
}: {
  title: string;
  brand: string | null;
  price: number;
  summary: string;
  comingSoon: boolean;
  locale?: Locale;
}) {
  const values = { title, price: formatCurrency(price, locale) };
  const lead = comingSoon
    ? m.products_metadata_productDescriptionComingSoon(values, { locale })
    : brand
      ? m.products_metadata_productDescription({ ...values, brand }, { locale })
      : m.products_metadata_productDescriptionNoBrand(values, { locale });
  const close = m.products_metadata_productDescriptionClose({}, { locale });

  const features = joinSummary(summary).split(", ").filter(Boolean);
  while (features.length > 0) {
    const sentence = `${features.join(", ").replace(/[.!]$/, "")}.`;
    const candidate = `${lead} ${sentence} ${close}`;
    if (candidate.length <= DESCRIPTION_LENGTH) return candidate;
    features.pop();
  }

  return `${lead} ${close}`;
}
