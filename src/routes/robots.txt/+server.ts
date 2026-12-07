import { absoluteUrl } from "#lib/seo/site.ts";

/**
 * Checkout and orders stay crawlable on purpose: they carry noindex, which a
 * crawler can only see if it may fetch them.
 */
export function GET() {
  return new Response(
    `User-Agent: *
Allow: /
Disallow: /admin
Disallow: /api/

Sitemap: ${absoluteUrl("/sitemap.xml")}
`,
    { headers: { "content-type": "text/plain" } },
  );
}
