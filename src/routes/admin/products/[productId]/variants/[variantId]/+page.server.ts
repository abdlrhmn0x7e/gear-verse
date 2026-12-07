import { error } from "@sveltejs/kit";
import { isAppError } from "#lib/errors/app-error.ts";
import { app } from "#server/application/index.ts";
import type { PageServerLoad } from "./$types";

const notFound = (cause: unknown) => {
  if (isAppError(cause) && cause.kind === "NOT_FOUND") error(404);
  throw cause;
};

export const load: PageServerLoad = async ({ params }) => {
  const productId = parseInt(params.productId);
  const variantId = parseInt(params.variantId);
  if (isNaN(productId) || isNaN(variantId)) error(404);

  const [product, variant] = await Promise.all([
    app.admin.productVariants.queries.findProductById(productId).catch(notFound),
    app.admin.productVariants.queries.findById(variantId).catch(notFound),
  ]);
  return { productId, variantId, product, variant };
};
