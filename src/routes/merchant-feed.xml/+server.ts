import { productIdentifiers } from "#lib/products/identifiers.ts";
import { openingOffer } from "#lib/products/stock.ts";
import { absoluteUrl, SITE_NAME } from "#lib/seo/site.ts";
import { app } from "#server/application/index.ts";
import type { RequestHandler } from "./$types";

function escapeXml(value: string) {
  return value
    .replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

export const GET: RequestHandler = async () => {
  const products = await app.public.products.queries.findMerchantFeedProducts();
  const items: string[] = [];

  for (const product of products) {
    const { price, inStock, allowBackorder } = openingOffer(product);
    // The storefront gives a lead time for backorders. Google requires a ship date on the landing page.
    if (!inStock && allowBackorder) continue;

    const title = Array.from(product.title).slice(0, 150).join("");
    const summary = Array.from(product.summary).slice(0, 5000).join("");
    const identifiers = productIdentifiers(
      product.slug,
      product.variants.length,
    );
    items.push(`    <item>
      <g:id>${product.id}</g:id>
      <title>${escapeXml(title)}</title>
      <description>${escapeXml(summary)}</description>
      <link>${escapeXml(absoluteUrl(`/products/${product.slug}`))}</link>
      <g:image_link>${escapeXml(absoluteUrl(product.thumbnailUrl))}</g:image_link>
      <g:brand>${escapeXml(product.brand)}</g:brand>
      ${identifiers ? `<g:gtin>${identifiers.gtin13}</g:gtin>` : ""}
      ${identifiers?.mpn ? `<g:mpn>${escapeXml(identifiers.mpn)}</g:mpn>` : ""}
      <g:condition>${product.condition.toLowerCase()}</g:condition>
      <g:price>${price.toFixed(2)} EGP</g:price>
      <g:availability>${inStock ? "in_stock" : "out_of_stock"}</g:availability>
    </item>`);
  }

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>${escapeXml(SITE_NAME)}</title>
    <link>${escapeXml(absoluteUrl("/"))}</link>
    <description>${escapeXml(SITE_NAME)} product catalog</description>
${items.join("\n")}
  </channel>
</rss>`,
    {
      headers: {
        "content-type": "application/rss+xml; charset=utf-8",
        "cache-control": "no-store",
      },
    },
  );
};
