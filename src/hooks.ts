import type { Reroute } from "@sveltejs/kit/hooks";
import { deLocalizeUrl } from "#lib/paraglide/runtime.js";

// /connect is English only, outside the locale routing, so /ar/connect/... stays an unknown storefront URL (a 404)
export const reroute: Reroute = ({ url }) =>
  /^\/ar\/connect(\/|$)/.test(url.pathname)
    ? url.pathname
    : deLocalizeUrl(url).pathname;
