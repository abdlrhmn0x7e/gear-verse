import { error } from "@sveltejs/kit";
import { isAppError } from "#lib/errors/app-error.ts";
import { app } from "#server/application/index.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ params }) => {
  const id = Number(params.productId);
  if (isNaN(id)) error(404);

  const product = await app.admin.products.queries
    .findById(id)
    .catch((cause: unknown) => {
      if (isAppError(cause) && cause.kind === "NOT_FOUND") error(404);
      throw cause;
    });
  return { product };
};
