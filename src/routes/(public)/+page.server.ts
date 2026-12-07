import { getHomePage } from "#lib/landing/home-page.server.ts";
import { m } from "#lib/paraglide/messages.js";
import { getLocale } from "#lib/paraglide/runtime.js";
import { pageMetadata } from "#lib/seo/metadata.ts";
import { getStoreSettings } from "#lib/store-settings.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ url }) => {
  const [home, settings] = await Promise.all([
    getHomePage(getLocale()),
    getStoreSettings(),
  ]);

  return {
    ...home,
    // the FAQ points to Discord only while no WhatsApp number is set
    discordUrl: settings.discordUrl,
    meta: pageMetadata({
      title: m.landing_metadata_title(),
      absoluteTitle: true,
      description: m.landing_metadata_description(),
      path: "/",
      origin: url.origin,
    }),
  };
};
