import { error } from "@sveltejs/kit";
import { isAppError } from "#lib/errors/app-error.ts";
import { getLocale } from "#lib/paraglide/runtime.js";
import { loadProductDetails } from "#lib/products/product-page.server.ts";
import { getProductReviews } from "#lib/reviews/reviews.server.ts";
import { getStoreSettings } from "#lib/store-settings.ts";
import { requireAdmin } from "#server/auth.ts";
import type { PageServerLoad } from "./$types";

/** The admin preview: drafts render too, uncached, for admins only. */
export const load: PageServerLoad = async ({ params }) => {
  await requireAdmin();

  const details = await loadProductDetails(
    params.slug,
    getLocale(),
    true,
  ).catch((cause: unknown) => {
    if (isAppError(cause) && cause.kind === "NOT_FOUND") error(404);
    throw cause;
  });
  const [settings, reviews] = await Promise.all([
    getStoreSettings(),
    getProductReviews(details.product.id),
  ]);

  return { ...details, ...reviews, whatsappNumber: settings.whatsappNumber };
};
