import { sql } from "drizzle-orm";
import { products, reviews } from "#server/db/schema/index.ts";

/** An indexed lookup per card, without loading comments or reviewer identities. */
export const productRating = sql<{ average: number; count: number } | null>`(
  select json_build_object('average', round(avg(${reviews.rating}), 1), 'count', count(*))
  from ${reviews}
  where ${reviews.productId} = ${products.id}
  having count(*) > 0
)`;
