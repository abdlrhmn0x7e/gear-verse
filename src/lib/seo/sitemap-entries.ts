import { app } from "#server/application/index.ts";
import { cached } from "#server/cache.ts";

/**
 * The indexable products and categories. "sitemap" is invalidated whenever a
 * product or category changes in a way that can move a page in or out:
 * publishing, archiving, stock and category edits.
 */
export function findSitemapEntries() {
  return cached("sitemap-entries", ["sitemap"], () =>
    app.public.sitemap.queries.findEntries(),
  );
}
