import { m } from "#lib/paraglide/messages.js";
import { pageMetadata } from "#lib/seo/metadata.ts";
import { getStoreSettings } from "#lib/store-settings.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ url }) => {
  const settings = await getStoreSettings();

  return {
    whatsappNumber: settings.whatsappNumber,
    meta: pageMetadata({
      title: m.returns_metadata_title(),
      description: m.returns_metadata_description(),
      path: "/returns",
      origin: url.origin,
    }),
  };
};
