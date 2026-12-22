import { and, eq, sql, type SQLWrapper } from "drizzle-orm";
import type { db } from "#server/db/index.ts";
import { buyerReviews, media, products } from "#server/db/schema/index.ts";

export type ReviewProduct = {
  id: number;
  title: string;
  slug: string;
  /** still on the store */
  live: boolean;
  thumbnailUrl: string | null;
};

const ids = sql`coalesce(${buyerReviews.productIds}, array[${buyerReviews.productId}])`;

/**
 * Whether the review is about this product, alone or with the rest of an order.
 * shortcut: reads every review; give `product_ids` a GIN index and split this into an OR when there are thousands
 */
export const isAbout = (productId: number | SQLWrapper) =>
  sql<boolean>`${productId} = any(${ids})`;

/** What the review is about: one product, or every product of an order reviewed together. */
export const reviewProducts = sql<ReviewProduct[]>`(
  select coalesce(json_agg(json_build_object(
    'id', p.id, 'title', p.title, 'slug', p.slug, 'live', p.published and not p.archived, 'thumbnailUrl', m.url
  ) order by array_position(${ids}, p.id)), '[]'::json)
  from ${products} p left join ${media} m on m.id = p.thumbnail_media_id
  where p.id = any(${ids})
)`;

/** Whether at least one of its products is still on the store. */
export const isOnStore = sql<boolean>`exists (
  select 1 from ${products} p where p.id = any(${ids}) and p.published and not p.archived
)`;

/**
 * A customer reviews the whole order or its items one by one, not both: once one is in, this closes the order's unused
 * links of the other kind.
 */
export async function closeOtherLinks(
  tx: Pick<typeof db, "update">,
  reviewId: number,
) {
  await tx
    .update(buyerReviews)
    .set({ expiresAt: new Date() })
    .where(
      and(
        eq(buyerReviews.status, "INVITED"),
        sql`(${buyerReviews.orderId}, ${buyerReviews.productIds} is null) = (
          select r.order_id, r.product_ids is not null from ${buyerReviews} r where r.id = ${reviewId}
        )`,
      ),
    );
}
