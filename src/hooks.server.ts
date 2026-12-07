import { error, redirect } from "@sveltejs/kit";
import { sequence, type Handle } from "@sveltejs/kit/hooks";
import {
  handleErrorWithSentry,
  initCloudflareSentryHandle,
  sentryHandle,
} from "@sentry/sveltekit";
import { PUBLIC_SENTRY_DSN } from "$app/env/public";
import { getTextDirection } from "#lib/paraglide/runtime.js";
import { paraglideMiddleware } from "#lib/paraglide/server.js";
import { isFacetedSearch, isListingPath } from "#lib/seo/faceted.ts";

// shortcut: hand-listed renamed product slugs, until slug edits in the admin record their own redirects
const redirects = new Map(
  ["", "/ar"].map((prefix) => [
    `${prefix}/products/razer-huntman-v3-pro-tenekyeless-8khz-white-editiongood-condition`,
    `${prefix}/products/razer-huntsman-v3-pro-tenkeyless-8khz-white-edition-used`,
  ]),
);

const handleRedirects: Handle = ({ event, resolve }) => {
  const { pathname, search } = event.url;
  const destination = redirects.get(pathname);
  if (destination) redirect(308, destination);
  // English lives at unprefixed URLs, so /en/... is a permanent redirect to its unprefixed twin
  if (/^\/en(\/|$)/.test(pathname)) {
    redirect(308, (pathname.slice(3) || "/") + search);
  }
  return resolve(event);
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
  // without a DSN the SDK stays disabled
  initCloudflareSentryHandle({ dsn: PUBLIC_SENTRY_DSN }),
  sentryHandle(),
  handleRedirects,
  handleAuthRateLimit,
  handleAdminGuard,
  handleFacetedNoindex,
  handleParaglide,
);

export const handleError = handleErrorWithSentry();
