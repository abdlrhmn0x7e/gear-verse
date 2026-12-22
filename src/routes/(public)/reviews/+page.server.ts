import { error } from "@sveltejs/kit";
import { m } from "#lib/paraglide/messages.js";
import { integer, parseQuery } from "#lib/query-params.ts";
import {
  getReviewsPage,
  REVIEWS_PAGE_SIZE,
} from "#lib/reviews/reviews.server.ts";
import { pageMetadata } from "#lib/seo/metadata.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ url }) => {
  const { page } = parseQuery({ page: integer.default(1) }, url.searchParams);
  if (page < 1) error(404);
  const { reviews, count } = await getReviewsPage(page);
  const pageCount = Math.max(1, Math.ceil(count / REVIEWS_PAGE_SIZE));
  if (page > pageCount) error(404);

  return {
    reviews,
    page,
    pageCount,
    meta: pageMetadata({
      title: m.products_reviews_page_title(),
      description: m.products_reviews_page_description(),
      // each page holds different reviews, so each is its own canonical
      path: page === 1 ? "/reviews" : `/reviews?page=${page}`,
      origin: url.origin,
      robots: count === 0 ? { index: false, follow: true } : undefined,
    }),
  };
};
