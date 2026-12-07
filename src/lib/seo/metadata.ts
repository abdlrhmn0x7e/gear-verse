import { routing, type Locale } from "#lib/i18n/routing.ts";
import { m } from "#lib/paraglide/messages.js";
import { getLocale, localizeHref } from "#lib/paraglide/runtime.js";

export const SITE_NAME = "Gear Verse";

export type MetadataImage = {
  url: string;
  width?: number;
  height?: number;
  alt?: string;
};

/** Everything a page's head says about it. `seo.svelte` renders it tag for tag as the Next.js app did. */
export type PageMetadata = {
  /** the whole `<title>`, " | Gear Verse" included */
  title: string;
  description: string;
  robots?: { index: boolean; follow: boolean };
  canonical: string;
  alternates: { hreflang: string; href: string }[];
  openGraph: {
    type: "website";
    title: string;
    description: string;
    url: string;
    siteName: string;
    locale: string;
    alternateLocale: string[];
    images: MetadataImage[];
  };
  twitter: {
    card: "summary_large_image";
    title: string;
    description: string;
    images: MetadataImage[];
  };
};

const OPEN_GRAPH_LOCALES = {
  en: "en_EG",
  ar: "ar_EG",
} satisfies Record<Locale, string>;

/** "/products" stays as is in English and becomes "/ar/products" in Arabic. */
export function localizedPath(path: string, locale: Locale) {
  return localizeHref(path, { locale });
}

/** A URL as Next's metadataBase resolved it: the bare origin for "/", absolute URLs untouched. */
function metadataUrl(origin: string, href: string) {
  if (/^https?:\/\//.test(href)) return href;
  return href === "/" ? origin : `${origin}${href}`;
}

/** hreflang for a page that exists in every locale, with English as the x-default. */
export function languageAlternates(path: string, origin: string) {
  return [...routing.locales, "x-default" as const].map((hreflang) => ({
    hreflang,
    href: metadataUrl(
      origin,
      localizedPath(
        path,
        hreflang === "x-default" ? routing.defaultLocale : hreflang,
      ),
    ),
  }));
}

/**
 * The head of a public page. The canonical is the page's own locale URL: an /ar page that pointed at its English
 * twin would drop out of the index.
 */
export function pageMetadata({
  title,
  absoluteTitle = false,
  description,
  path,
  origin,
  images,
  robots,
  locale = getLocale(),
}: {
  title: string;
  /** true when `title` is the whole `<title>`; otherwise " | Gear Verse" follows it */
  absoluteTitle?: boolean;
  description: string;
  /** the unprefixed path, e.g. "/returns" */
  path: string;
  /** the site's origin, e.g. "https://gearverse-eg.com" */
  origin: string;
  /** defaults to the site's Open Graph image */
  images?: string[];
  robots?: PageMetadata["robots"];
  locale?: Locale;
}): PageMetadata {
  const url = metadataUrl(origin, localizedPath(path, locale));
  const ogImages: MetadataImage[] = images?.length
    ? images.map((image) => ({ url: metadataUrl(origin, image) }))
    : [
        {
          url: metadataUrl(origin, "/opengraph-image.png"),
          width: 1200,
          height: 630,
          alt: m.common_metadata_siteImageAlt({}, { locale }),
        },
      ];

  return {
    title: absoluteTitle ? title : `${title} | ${SITE_NAME}`,
    description,
    robots,
    canonical: url,
    alternates: languageAlternates(path, origin),
    openGraph: {
      type: "website",
      title,
      description,
      url,
      siteName: SITE_NAME,
      locale: OPEN_GRAPH_LOCALES[locale],
      alternateLocale: routing.locales
        .filter((other) => other !== locale)
        .map((other) => OPEN_GRAPH_LOCALES[other]),
      images: ogImages,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ogImages,
    },
  };
}
