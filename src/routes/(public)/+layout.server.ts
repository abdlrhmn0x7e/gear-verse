import { pickSocialLinks } from "#lib/components/social-links.ts";
import { getLocale } from "#lib/paraglide/runtime.js";
import { getStoreSettings } from "#lib/store-settings.ts";
import { app } from "#server/application/index.ts";
import { cached } from "#server/cache.ts";
import type { LayoutServerLoad } from "./$types";

/** Root categories with a product that can be bought, for the navbar, the phone menu and the footer. */
function getMenuCategories() {
  const locale = getLocale();
  return cached(
    `menu-categories:${locale}`,
    ["categories-menu", "sitemap"],
    async () => {
      const roots = await app.public.categories.queries.findRoots(locale);
      return roots.map(({ name, slug, icon, fallback }) => ({
        name,
        slug,
        icon,
        fallback,
      }));
    },
  );
}

// the same for every visitor: who they are and their cart load in the browser
export const load: LayoutServerLoad = async () => {
  const [settings, categories] = await Promise.all([
    getStoreSettings(),
    getMenuCategories(),
  ]);

  return {
    categories,
    whatsappNumber: settings.whatsappNumber,
    socialLinks: pickSocialLinks(settings),
  };
};
