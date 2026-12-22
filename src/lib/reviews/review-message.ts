import type { Locale } from "#lib/i18n/routing.ts";

/** The WhatsApp message that asks a customer for a review, in each language. Edited in the store settings. */
export type ReviewMessageTemplates = Record<Locale, string>;

export const reviewMessagePlaceholders = [
  { key: "links", label: "Review links" },
] as const;

export const defaultReviewMessageTemplates: ReviewMessageTemplates = {
  ar: `شكرًا إنك طلبت من Gear Verse! نتمنى يكون طلبك عجبك.

تقييمك بيفرق معانا جدًا وبيساعد غيرك يختار. مش هياخد منك غير دقيقة ومن غير تسجيل دخول، وكل لينك بيشتغل مرة واحدة.

{{links}}`,
  en: `Thanks for ordering from Gear Verse! We hope you're loving your gear.

Your review means a lot to us and helps other people choose. It takes a minute, no account needed, and each link works once.

{{links}}`,
};

/** A link to what it reviews: one product, or everything in the order. */
type MessageLink = { titles: string[]; url: string };

export function renderReviewMessage(template: string, links: MessageLink[]) {
  const text = links
    .map(({ titles, url }) =>
      titles.length > 1
        ? `${titles.map((title) => `• ${title}`).join("\n")}\n${url}`
        : `${titles[0]}\n${url}`,
    )
    .join("\n\n");
  // a function, so a "$" in a title stays a "$"
  return template.replaceAll("{{links}}", () => text);
}
