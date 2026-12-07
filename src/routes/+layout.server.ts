import { getLocale } from "#lib/paraglide/runtime.js";
import { siteJsonLd } from "#lib/seo/structured-data.ts";
import { getStoreSettings } from "#lib/store-settings.ts";
import type { LayoutServerLoad } from "./$types";

export const load: LayoutServerLoad = async ({ url }) => ({
  // the store's structured data, with its social profiles from the admin store settings, on every page
  siteJsonLd: siteJsonLd(await getStoreSettings(), getLocale(), url.origin),
});
