import { verifyOAuthQueryParams } from "@better-auth/oauth-provider";
import { redirect } from "@sveltejs/kit";
import { dev } from "$app/env";
import { auth, isActiveAdmin } from "#server/auth.ts";
import type { RequestHandler } from "./$types";

/**
 * Where an authorization code may be delivered without asking. Consent is given on the admin's behalf, so a client
 * someone registered with their own redirect URI must never get it silently: the code only reaches the redirect host.
 */
const trustedRedirectHosts = new Set([
  "chatgpt.com",
  "chat.openai.com",
  "claude.ai",
  "claude.com",
  ...(dev ? ["localhost", "127.0.0.1"] : []),
]);

function isTrustedRedirect(redirectUri: string | null) {
  if (!redirectUri || !URL.canParse(redirectUri)) return false;
  const { protocol, hostname } = new URL(redirectUri);
  const isLocal = hostname === "localhost" || hostname === "127.0.0.1";
  return (
    trustedRedirectHosts.has(hostname) &&
    (protocol === "https:" || (isLocal && protocol === "http:"))
  );
}

export const GET: RequestHandler = async ({ request, url: requestUrl }) => {
  const query = requestUrl.search.slice(1);
  const { secret } = await auth.$context;

  if (!(await verifyOAuthQueryParams(query, secret))) {
    return new Response(
      "This link is invalid or has expired. Start connecting again from ChatGPT or Claude.",
      { status: 400 },
    );
  }

  // the cookie cache could still hold a role or ban from before a change
  const session = await auth.api.getSession({
    headers: request.headers,
    query: { disableCookieCache: true },
  });
  if (!session || !isActiveAdmin(session.user)) {
    redirect(307, "/connect/denied");
  }

  if (!isTrustedRedirect(requestUrl.searchParams.get("redirect_uri"))) {
    redirect(307, "/connect/denied?reason=client");
  }

  const response = await auth.api.oauth2Consent({
    body: { accept: true, oauth_query: query },
    headers: request.headers,
    // consent finishes by running the authorize endpoint, which reads the request
    request,
    // the parsed result comes back empty; the response carries the redirect
    asResponse: true,
  });
  const { url } = (await response.json()) as { url?: string };
  if (!response.ok || !url) {
    return new Response(
      "Couldn't finish connecting. Start again from ChatGPT or Claude.",
      { status: 400 },
    );
  }

  // the client's redirect URI, already checked against trustedRedirectHosts
  redirect(307, new URL(url, requestUrl).href, { external: true });
};
