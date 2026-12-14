import { m } from "#lib/paraglide/messages.js";
import { pageMetadata } from "#lib/seo/metadata.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = ({ url }) => ({
  meta: pageMetadata({
    title: m.info_contact_title(),
    description: m.info_contact_description(),
    path: "/contact",
    origin: url.origin,
  }),
});
