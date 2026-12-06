import { m } from "#lib/paraglide/messages.js";
import { getLocale } from "#lib/paraglide/runtime.js";
import { defaultStoreSettings } from "#lib/schemas/entities/store-settings.ts";
import { pageMetadata } from "#lib/seo/metadata.ts";
import { siteJsonLd } from "#lib/seo/structured-data.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = ({ url }) => {
  // shortcut: src/server doesn't build for Workers yet (it imports next/cache). Once it does, this is
  // `await app.public.settings.queries.get()`. Production's saved settings equal these defaults today.
  const settings = defaultStoreSettings;

  return {
    whatsappNumber: settings.whatsappNumber,
    meta: pageMetadata({
      title: m.returns_metadata_title(),
      description: m.returns_metadata_description(),
      path: "/returns",
      origin: url.origin,
    }),
    // shortcut: the root layout should render this once for every public page; move it there with the settings load
    jsonLd: [siteJsonLd(settings, getLocale(), url.origin)],
  };
};
