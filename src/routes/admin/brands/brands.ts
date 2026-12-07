import type { RouterOutput } from "#lib/trpc.ts";
import { integer, sortBy, string } from "#lib/query-params.ts";

export type BrandRow =
  RouterOutput["admin"]["brands"]["queries"]["getPage"]["data"][number];

// shortcut: loads every brand (14 today) and searches, sorts and pages them in the browser; move search and sort to
// the procedure past a few hundred
export const brandsInput = { pageSize: 500 };
export const brandsKey = ["admin", "brands", "getPage", brandsInput] as const;

export const brandsQuery = {
  q: string.default(""),
  sort: sortBy(["name", "slug", "productCount"]),
  page: integer.default(1),
};
