import { sql } from "drizzle-orm";
import { buyerReviews, products } from "#server/db/schema/index.ts";
import { isAbout } from "./review-products.ts";

/** The average and count of the product's approved reviews, or null without any. */
export const productRating = sql<{ average: number; count: number } | null>`(
  select json_build_object('average', round(avg(${buyerReviews.rating}), 1), 'count', count(*))
  from ${buyerReviews}
  where ${isAbout(products.id)} and ${buyerReviews.status} = 'APPROVED'
  having count(*) > 0
)`;
