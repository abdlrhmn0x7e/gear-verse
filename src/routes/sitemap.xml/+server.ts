import { routing, type Locale } from "#lib/i18n/routing.ts";
import { getReviewsPage } from "#lib/reviews/reviews.server.ts";
import { GUIDE_LIST } from "#lib/seo/guides.ts";
import { findSitemapEntries } from "#lib/seo/sitemap-entries.ts";
import { absoluteUrl } from "#lib/seo/site.ts";

// English stays unprefixed and Arabic lives under /ar, so "/" in Arabic is "/ar"
function localizedPath(path: string, locale: Locale) {
  if (locale === routing.defaultLocale) return path;
  return `/${locale}${path === "/" ? "" : path}`;
}

const escapeXml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export async function GET() {
  const [{ products, categories }, { reviews }] = await Promise.all([
    findSitemapEntries(),
    getReviewsPage(1),
  ]);
  // the home page and the store list the newest products
  const newest = products[0]?.updatedAt;

  const pages: { path: string; lastModified?: Date }[] = [
    { path: "/", lastModified: newest },
    { path: "/products", lastModified: newest },
    { path: "/guides", lastModified: new Date("2026-11-23") },
    ...GUIDE_LIST.map((guide) => ({
      path: `/guides/${guide.slug}`,
      lastModified: new Date(guide.dateModified),
    })),
    // noindex until the first review is approved
    ...(reviews[0]
      ? [{ path: "/reviews", lastModified: reviews[0].submittedAt }]
      : []),
    { path: "/about" },
    { path: "/contact" },
    { path: "/shipping" },
    { path: "/returns" },
    { path: "/privacy" },
    { path: "/terms" },
    ...categories.map((category) => ({
      path: `/categories/${category.slug}`,
      lastModified: category.updatedAt,
    })),
    ...products.map((product) => ({
      path: `/products/${product.slug}`,
      lastModified: product.updatedAt,
    })),
  ];

  // every page once per locale, each entry naming all of its language versions
  const urls = pages.flatMap(({ path, lastModified }) => {
    const alternates = [
      ...routing.locales.map(
        (locale) => [locale, localizedPath(path, locale)] as const,
      ),
      ["x-default", localizedPath(path, routing.defaultLocale)] as const,
    ]
      .map(
        ([hreflang, href]) =>
          `<xhtml:link rel="alternate" hreflang="${hreflang}" href="${escapeXml(absoluteUrl(href))}" />\n`,
      )
      .join("");
    const lastmod = lastModified
      ? `<lastmod>${lastModified.toISOString()}</lastmod>\n`
      : "";
    return routing.locales.map(
      (locale) =>
        `<url>\n<loc>${escapeXml(absoluteUrl(localizedPath(path, locale)))}</loc>\n${alternates}${lastmod}</url>\n`,
    );
  });

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join("")}</urlset>
`,
    { headers: { "content-type": "application/xml" } },
  );
}
