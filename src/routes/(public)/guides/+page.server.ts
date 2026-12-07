import { guideCard } from "#lib/guides/copy.ts";
import { m } from "#lib/paraglide/messages.js";
import { getLocale } from "#lib/paraglide/runtime.js";
import { GUIDE_SLUGS } from "#lib/seo/guides.ts";
import { pageMetadata } from "#lib/seo/metadata.ts";
import { breadcrumbJsonLd } from "#lib/seo/structured-data.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = ({ url }) => ({
  guides: GUIDE_SLUGS.map(guideCard),
  meta: pageMetadata({
    title: m.guides_metadata_title(),
    description: m.guides_metadata_description(),
    path: "/guides",
    origin: url.origin,
  }),
  jsonLd: [
    breadcrumbJsonLd(
      [
        { name: m.products_breadcrumbStore(), path: "/products" },
        { name: m.guides_article_breadcrumbGuides(), path: "/guides" },
      ],
      getLocale(),
      url.origin,
    ),
  ],
});
