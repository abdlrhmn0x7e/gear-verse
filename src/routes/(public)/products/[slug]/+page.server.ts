import { error } from "@sveltejs/kit";
import { m } from "#lib/paraglide/messages.js";
import { getLocale } from "#lib/paraglide/runtime.js";
import { getProductPage } from "#lib/products/product-page.server.ts";
import { openingOffer } from "#lib/products/stock.ts";
import { getProductReviews } from "#lib/reviews/reviews.server.ts";
import { pageMetadata } from "#lib/seo/metadata.ts";
import { productMetaDescription, productPageTitle } from "#lib/seo/product.ts";
import {
  breadcrumbJsonLd,
  categoryTrail,
  productJsonLd,
} from "#lib/seo/structured-data.ts";
import { getStoreSettings } from "#lib/store-settings.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ params, url }) => {
  const locale = getLocale();
  const page = await getProductPage(params.slug, locale);
  // unpublished, archived and unknown products are a 404, decided before anything renders
  if (!page) error(404);

  const { metadata, ...details } = page;
  const [settings, reviews] = await Promise.all([
    getStoreSettings(),
    getProductReviews(details.product.id),
  ]);

  const { seo } = metadata;
  const path = `/products/${metadata.slug}`;

  return {
    ...details,
    ...reviews,
    whatsappNumber: settings.whatsappNumber,
    meta: pageMetadata({
      // an admin-set title goes through the " | Gear Verse" template; the default sizes itself
      title: seo?.pageTitle ?? productPageTitle(metadata.title),
      absoluteTitle: !seo?.pageTitle,
      description:
        seo?.metaDescription ??
        productMetaDescription({
          title: metadata.title,
          brand: metadata.brand?.name ?? null,
          price: metadata.price,
          summary: metadata.summary,
          comingSoon: details.product.comingSoon,
        }),
      path,
      origin: url.origin,
      images: [...new Set([metadata.thumbnailUrl, ...metadata.media])].filter(
        Boolean,
      ),
    }),
    jsonLd: [
      productJsonLd({
        product: {
          ...metadata,
          variantCount: details.product.variants.length,
          ...openingOffer(details.product),
          reviews: reviews.reviews,
        },
        categoryPath: details.categoryPath,
        locale,
        origin: url.origin,
      }),
      breadcrumbJsonLd(
        [
          ...categoryTrail(details.categoryPath, m.products_breadcrumbStore()),
          { name: metadata.title, path },
        ],
        locale,
        url.origin,
      ),
    ],
  };
};
