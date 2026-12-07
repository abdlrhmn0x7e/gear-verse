import { goto } from "$app/navigation";
import { authClient } from "#lib/auth-client.ts";
import { localizeHref } from "#lib/i18n/navigation.ts";

/** Signs out, then lands on the home page, where a fresh anonymous session takes over. */
export async function signOut() {
  await authClient.signOut();
  await goto(localizeHref("/"), { refreshAll: true });
}
