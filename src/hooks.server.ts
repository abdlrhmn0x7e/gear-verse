import { error, redirect } from "@sveltejs/kit";
import { sequence, type Handle } from "@sveltejs/kit/hooks";
import { dev } from "$app/env";
import { NOINDEX } from "$app/env/private";
import { PUBLIC_APP_URL } from "$app/env/public";
import { getTextDirection } from "#lib/paraglide/runtime.js";
import { paraglideMiddleware } from "#lib/paraglide/server.js";
import { isFacetedSearch, isListingPath } from "#lib/seo/faceted.ts";

const appUrl = new URL(PUBLIC_APP_URL);

/**
 * Called by an OAuth client's server (ChatGPT, Claude), as a form and with no Origin header, as the OAuth spec has it.
 * They read no cookie: the request proves itself with its code, verifier or token.
 */
const OAUTH_CLIENT_ENDPOINTS = new Set([
  "/api/auth/oauth2/token",
  "/api/auth/oauth2/revoke",
  "/api/auth/oauth2/introspect",
]);
// what a browser can send to another site without a CORS preflight
const FORM_CONTENT_TYPES = new Set([
  "application/x-www-form-urlencoded",
  "multipart/form-data",
  "text/plain",
  "text/ping",
]);
const WRITE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * SvelteKit's cross-site form check (runtime/server/csrf.js), which is switched off in vite.config.ts because it
 * cannot exempt a route: a form-like write is refused unless its Origin is the site's own. Like SvelteKit's, it does
 * not run in dev.
 */
const handleCrossSiteForms: Handle = ({ event, resolve }) => {
  const { request, url } = event;
  const type = request.headers
    .get("content-type")
    ?.split(";")[0]
    ?.trim()
    .toLowerCase();
  if (
    !dev &&
    WRITE_METHODS.has(request.method) &&
    (!type || FORM_CONTENT_TYPES.has(type)) &&
    request.headers.get("origin") !== url.origin &&
    !OAUTH_CLIENT_ENDPOINTS.has(url.pathname)
  ) {
    return new Response(
      `Cross-site ${request.method} form submissions are forbidden`,
      { status: 403 },
    );
  }
  return resolve(event);
};

const handleRedirects: Handle = ({ event, resolve }) => {
  const { pathname, search } = event.url;
  // The site over plain http would name http URLs as canonical, where production always names https ones.
  // Only for the site's own host, so a local run on http://localhost is left alone.
  // Its www twin reaches the Worker through a route in wrangler.live.jsonc: the zone's own www redirect answers
  // https only, and http://www ended in a 522.
  if (
    (event.url.protocol === "http:" &&
      appUrl.protocol === "https:" &&
      event.url.host === appUrl.host) ||
    event.url.host === `www.${appUrl.host}`
  ) {
    redirect(301, appUrl.origin + pathname + search, {
      external: [appUrl.origin],
    });
  }
  // English lives at unprefixed URLs, so /en/... is a permanent redirect to its unprefixed twin
  if (/^\/en(\/|$)/.test(pathname)) {
    // the query re-encoded, as production's redirect does ("a%20b" becomes "a+b")
    const query = new URLSearchParams(search).toString();
    redirect(308, (pathname.slice(3) || "/") + (query && `?${query}`));
  }
  return resolve(event);
};

/** A preview deployment sets NOINDEX, and then nothing it serves may be indexed or followed. */
const handleNoindex: Handle = async ({ event, resolve }) => {
  const response = await resolve(event);
  if (NOINDEX) response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
};

/**
 * Filtered and sorted listings copy the clean page, so they stay out of the index while their links are still
 * followed. A header rather than page metadata, so the page's HTML doesn't depend on its query.
 */
const handleFacetedNoindex: Handle = async ({ event, resolve }) => {
  const response = await resolve(event);
  if (
    isListingPath(event.url.pathname) &&
    isFacetedSearch(event.url.searchParams)
  ) {
    response.headers.set("X-Robots-Tag", "noindex, follow");
  }
  return response;
};

/** Auth routes: 30 requests per minute per visitor. */
const handleAuthRateLimit: Handle = async ({ event, resolve }) => {
  if (!event.url.pathname.startsWith("/api/auth")) return resolve(event);

  const { ratelimit } = await import("#server/ratelimit.ts");
  if (!ratelimit) return resolve(event);

  // Cloudflare sends the visitor's IP only in cf-connecting-ip, which the adapter returns here
  const { success, reset } = await ratelimit.auth.limit(
    event.getClientAddress(),
  );
  if (!success) {
    return Response.json(
      {
        error: "Too many requests",
        message: `Rate limit exceeded. Try again at ${new Date(reset).toISOString()}`,
      },
      { status: 429 },
    );
  }

  return resolve(event);
};

const isAdminRoute = (routeId: string | null) =>
  routeId === "/admin" || !!routeId?.startsWith("/admin/");

/**
 * The admin is for admins only; anyone else gets the storefront's 404. Matched on the route rather than the path, as
 * reroute strips a locale: /ar/admin would reach the admin routes past a path test. The admin is English only, so a
 * localized path is a 404 too.
 */
const handleAdminGuard: Handle = async ({ event, resolve }) => {
  if (!isAdminRoute(event.route.id)) return resolve(event);
  if (!/^\/admin(\/|$)/.test(event.url.pathname)) error(404);

  // loaded here only: the auth server pulls in the database and adapters, and every storefront page and link
  // preload also runs these hooks, so importing it up top would cost each cold start for nothing
  const { getSession } = await import("#server/auth.ts");
  const session = await getSession();

  if (session?.user.role !== "admin") {
    error(404);
  }

  return resolve(event);
};

const handleParaglide: Handle = ({ event, resolve }) =>
  paraglideMiddleware(event.request, ({ request, locale }) =>
    resolve(
      { ...event, request },
      {
        transformPageChunk: ({ html }) =>
          html
            .replace("%paraglide.lang%", locale)
            .replace("%paraglide.dir%", getTextDirection(locale))
            // the admin's own palette, :root.admin in layout.css
            .replace(
              "%html.class%",
              isAdminRoute(event.route.id) ? " admin" : "",
            ),
      },
    ),
  );

export const handle = sequence(
  handleCrossSiteForms,
  handleNoindex,
  handleRedirects,
  handleAuthRateLimit,
  handleAdminGuard,
  handleFacetedNoindex,
  handleParaglide,
);
