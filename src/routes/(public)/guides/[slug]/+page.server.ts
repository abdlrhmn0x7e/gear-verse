import { error } from "@sveltejs/kit";
import type { Locale } from "#lib/i18n/routing.ts";
import { GUIDE_COPY, guideCard } from "#lib/guides/copy.ts";
import { m } from "#lib/paraglide/messages.js";
import { getLocale } from "#lib/paraglide/runtime.js";
import { GUIDES, isGuideSlug } from "#lib/seo/guides.ts";
import { pageMetadata } from "#lib/seo/metadata.ts";
import { articleJsonLd, breadcrumbJsonLd } from "#lib/seo/structured-data.ts";
import { getStoreSettings } from "#lib/store-settings.ts";
import { app } from "#server/application/index.ts";
import { cached } from "#server/cache.ts";
import type { PageServerLoad } from "./$types";

/** The category's newest four products already on sale, for the "in stock" row under a guide. */
function getFeaturedProducts(categorySlug: string, locale: Locale) {
  return cached(
    `guide-products:${categorySlug}:${locale}`,
    ["recent-products", "sitemap", "categories-menu", "reviews"],
    async () => {
      const page = await app.public.categories.queries.getProductsPage({
        pageSize: 4,
        excludeComingSoon: true,
        slug: categorySlug,
        filters: { brands: undefined, attributes: [], price: undefined },
        locale,
      });
      return page.data;
    },
  );
}

export const load: PageServerLoad = async ({ params, url }) => {
  const { slug } = params;
  if (!isGuideSlug(slug)) error(404);

  const guide = GUIDES[slug];
  const copy = GUIDE_COPY[slug];
  const locale = getLocale();
  const path = `/guides/${slug}`;
  const [{ whatsappNumber }, featuredProducts] = await Promise.all([
    getStoreSettings(),
    getFeaturedProducts(guide.featuredCategorySlug, locale),
  ]);
  const title = copy.title();
  const description = copy.metaDescription();

  return {
    title,
    intro: copy.intro(),
    sections: guide.sectionKeys.map((key) => ({
      heading: copy.sections[key]!.heading(),
      body: copy.sections[key]!.body(),
    })),
    featuredCategorySlug: guide.featuredCategorySlug,
    featuredProducts,
    related: guide.relatedSlugs.map(guideCard),
    whatsappNumber,
    meta: pageMetadata({
      title: copy.metaTitle(),
      description,
      path,
      origin: url.origin,
    }),
    jsonLd: [
      breadcrumbJsonLd(
        [
          { name: m.products_breadcrumbStore(), path: "/products" },
          { name: m.guides_article_breadcrumbGuides(), path: "/guides" },
          { name: title, path },
        ],
        locale,
        url.origin,
      ),
      articleJsonLd({
        title,
        description,
        path,
        datePublished: guide.datePublished,
        dateModified: guide.dateModified,
        locale,
        origin: url.origin,
      }),
    ],
  };
};
