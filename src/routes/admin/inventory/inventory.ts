import CircleAlertIcon from "~icons/lucide/circle-alert";
import CircleCheckIcon from "~icons/lucide/circle-check";
import CircleOffIcon from "~icons/lucide/circle-off";
import type { Component } from "svelte";
import type { QueryValues } from "#lib/query-params.ts";
import type { inventoryQuery } from "#lib/admin/list-queries.ts";
import type { InventoryItemsGetPageInput } from "#lib/schemas/contracts/admin/inventory-items.ts";
import type { RouterOutput } from "#lib/trpc.ts";

export type InventoryProductRow =
  RouterOutput["admin"]["inventoryItems"]["queries"]["getPage"]["data"][number];
export type InventoryItemRow = InventoryProductRow["items"][number];

/** A stock row: a product without variants, or one variant of a group. */
export type InventoryItemNode = {
  kind: "item";
  key: string;
  productId: number;
  item: InventoryItemRow;
  title: string;
  thumbnailUrl: string | null;
};

/** A row of the grid: a stock row, or a product with a stock row per variant under it. */
export type InventoryNode =
  | InventoryItemNode
  | {
      kind: "group";
      key: string;
      productId: number;
      title: string;
      thumbnailUrl: string | null;
      variants: InventoryItemNode[];
    };

/** The server filters by the search alone, a page of 15 products at a time, as the Next.js admin asked. */
export function inventoryInput({
  inventorySearch,
}: Pick<QueryValues<typeof inventoryQuery>, "inventorySearch">) {
  return {
    pageSize: 15,
    filters: { inventorySearch: inventorySearch || undefined },
  } satisfies InventoryItemsGetPageInput;
}

export type InventoryInput = ReturnType<typeof inventoryInput>;

export const inventoryKey = (input: InventoryInput) =>
  ["admin", "inventoryItems", "getPage", "infinite", input] as const;

/**
 * One row per product: a product without variants is its own stock row, one with variants groups a row per variant.
 * `items` is every stock row, the rows a save looks at.
 */
export function toInventoryTree(products: InventoryProductRow[]) {
  const items: InventoryItemRow[] = [];

  function toItemNode(
    key: string,
    productId: number,
    item: InventoryItemRow,
    title: string,
    thumbnailUrl: string | null,
  ): InventoryItemNode {
    items.push(item);
    return { kind: "item", key, productId, item, title, thumbnailUrl };
  }

  const nodes = products.map((product): InventoryNode => {
    const [only] = product.items;
    if (product.items.length === 1 && only && !only.productVariantId) {
      return toItemNode(
        `p-${product.id}`,
        product.id,
        only,
        product.title,
        product.thumbnailUrl,
      );
    }

    return {
      kind: "group",
      key: `p-${product.id}`,
      productId: product.id,
      title: product.title,
      thumbnailUrl: product.thumbnailUrl,
      variants: product.items.map((item) =>
        toItemNode(
          `i-${item.id}`,
          product.id,
          item,
          // a product level row left over from before the product had variants
          item.productVariantId
            ? item.values.filter(Boolean).join(" / ") || "Variant"
            : "No variant",
          item.thumbnailUrl,
        ),
      ),
    };
  });

  return { nodes, items };
}

// The storefront starts saying "only N left" under this many.
export const LOW_STOCK_BELOW = 4;

export type StockStatus = {
  label: string;
  variant: "error" | "warning" | "success";
  icon: Component;
};

export const stockStatuses = {
  error: { label: "Out of stock", variant: "error", icon: CircleOffIcon },
  warning: { label: "Low stock", variant: "warning", icon: CircleAlertIcon },
  success: { label: "In stock", variant: "success", icon: CircleCheckIcon },
} satisfies Record<string, StockStatus>;

export function stockStatus(quantity: number | undefined): StockStatus {
  if (!quantity || quantity <= 0) return stockStatuses.error;
  if (quantity < LOW_STOCK_BELOW) return stockStatuses.warning;
  return stockStatuses.success;
}

/** The worst status among a group's variants, and how many of them it covers. */
export function groupStatus(quantities: (number | undefined)[]) {
  const statuses = quantities.map((q) => stockStatus(q).variant);
  const out = statuses.filter((v) => v === "error").length;
  const low = statuses.filter((v) => v === "warning").length;

  if (out) {
    return {
      ...stockStatuses.error,
      label: out === statuses.length ? "Out of stock" : `${out} out of stock`,
    };
  }
  if (low) return { ...stockStatuses.warning, label: `${low} low stock` };
  return stockStatuses.success;
}

export function pluralVariants(count: number) {
  return count === 1 ? "1 variant" : `${count} variants`;
}
