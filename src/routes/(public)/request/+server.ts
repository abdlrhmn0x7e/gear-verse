import { m } from "#lib/paraglide/messages.js";
import { getLocale } from "#lib/paraglide/runtime.js";
import { localizedPath } from "#lib/seo/metadata.ts";
import { getStoreSettings } from "#lib/store-settings.ts";
import { requestedItem, whatsAppLink } from "#lib/whatsapp.ts";
import type { RequestHandler } from "./$types";

/**
 * Every "Request an item" entry point links here, with what the customer typed or searched for in `?item=`,
 * and lands in a WhatsApp chat with the request already written. One URL keeps the store's number out of
 * client code and leaves a single place to count requests later. Until a number is set, the FAQ's contact
 * line is the closest way to reach the team.
 */
/** As Response.redirect serializes `location` (`'` becomes %27), but with headers SvelteKit's hooks can still set. */
const redirect = (location: string | URL) =>
  new Response(null, {
    status: 307,
    headers: { location: new URL(location).href },
  });

export const GET: RequestHandler = async ({ url }) => {
  const { whatsappNumber } = await getStoreSettings();
  if (!whatsappNumber) {
    return redirect(new URL(`${localizedPath("/", getLocale())}#faq`, url));
  }

  // the chat opens in the visitor's language, which the URL's locale sets
  const item = requestedItem(url.searchParams.get("item"));
  return redirect(
    whatsAppLink(
      whatsappNumber,
      item
        ? m.common_whatsapp_requestItem({ item })
        : m.common_whatsapp_requestAnything(),
    ),
  );
};
