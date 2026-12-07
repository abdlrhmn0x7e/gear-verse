import { fetchClientMetadataResource } from "@better-auth/cimd/node";
import { isIP } from "node:net";

const isWorker = globalThis.navigator?.userAgent === "Cloudflare-Workers";

/**
 * Fetches a URL an outsider chose: an OAuth client's metadata document, or an image link a chat client handed the MCP
 * server. HTTPS only, public addresses only, and a redirect is returned to the caller, never followed.
 *
 * In Node that is better-auth's transport, which pins the connection to DNS answers it has checked. The Workers
 * runtime has no `lookup` option on `node:https`, so that transport throws there. A Worker needs no pinning: with the
 * `global_fetch_strictly_public` flag in the wrangler configs, its `fetch` reaches public addresses only.
 */
export const publicFetch: typeof fetchClientMetadataResource = isWorker
  ? async (input, init) => {
      const request = new Request(input, { ...init, redirect: "manual" });
      const url = new URL(request.url);
      // a named host only: an address typed into the link is how a request is aimed at a private network
      if (
        url.protocol !== "https:" ||
        isIP(url.hostname.replace(/^\[|\]$/g, "")) !== 0
      ) {
        throw new TypeError(
          "publicFetch requires an HTTPS URL with a hostname",
        );
      }
      return fetch(request);
    }
  : fetchClientMetadataResource;
