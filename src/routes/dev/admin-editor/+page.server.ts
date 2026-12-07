import { app } from "#server/application/index.ts";
import { requireAdmin } from "#server/auth.ts";
import type { PageServerLoad } from "./$types";

// Every stored description, for the round-trip check, and one product's media and variants to reorder.
// Admin only, like the editor: run `DEV_ADMIN_EMAIL=... bun run dev`.
export const load: PageServerLoad = async () => {
  await requireAdmin();

  const { data: page } = await app.admin.products.queries.getPage({
    pageSize: 200,
  });
  const products = await Promise.all(
    page.map(({ id }) => app.admin.products.queries.findById(id)),
  );

  return {
    products: products.map(
      ({ id, title, description, descriptionAr, media, variants }) => ({
        id,
        title,
        description,
        descriptionAr,
        media,
        variants: variants.map((variant) => ({
          id: variant.id,
          name: Object.values(variant.optionValues)
            .map((value) => value.value)
            .join(" / "),
          thumbnail: variant.thumbnail.url,
        })),
      }),
    ),
  };
};
