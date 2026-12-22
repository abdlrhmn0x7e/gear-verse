<script lang="ts">
  import PencilLineIcon from "~icons/lucide/pencil-line";
  import { localizeHref } from "#lib/i18n/navigation.ts";
  import { productReviewPath } from "#lib/orders/review-links.ts";
  import type { Order } from "#lib/orders/status.ts";
  import { m } from "#lib/paraglide/messages.js";
  import OrderThumbnail from "./order-thumbnail.svelte";

  let { products }: { products: Order["reviewProducts"] } = $props();
</script>

<ul class="space-y-3">
  {#each products as product (product.productId)}
    <li>
      <a
        href={localizeHref(productReviewPath(product.slug))}
        class="flex items-center gap-3 rounded-2xl bg-card p-3 outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
      >
        <OrderThumbnail src={product.thumbnailUrl} alt="" size={56} />
        <span class="min-w-0 space-y-1">
          <bdi class="line-clamp-2 text-sm font-medium wrap-anywhere">
            {product.title}
          </bdi>
          <span
            class="flex items-center gap-1.5 text-sm font-medium text-brand-text"
          >
            <PencilLineIcon class="size-4" />
            {product.reviewed
              ? m.products_reviews_edit()
              : m.products_reviews_write()}
          </span>
        </span>
      </a>
    </li>
  {/each}
</ul>
