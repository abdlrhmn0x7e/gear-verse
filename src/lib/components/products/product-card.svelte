<script lang="ts" module>
  import type { RouterOutput } from "#lib/trpc.ts";

  export type ProductCardItem =
    RouterOutput["public"]["products"]["queries"]["getPage"]["data"][number];

  /** Grid for the store and category listings, which share their row with the filter sidebar. */
  export const productGridClassName =
    "grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-6 xl:grid-cols-3";
</script>

<script lang="ts">
  import ImageWithFallback from "#lib/components/image-with-fallback.svelte";
  import { Badge } from "#lib/components/ui/badge/index.ts";
  import { localizeHref } from "#lib/i18n/navigation.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { getDiscountPercentage } from "#lib/products/stock.ts";
  import { formatCurrency } from "#lib/utils/format-currency.ts";

  let {
    product,
    sizes = "(min-width: 1024px) 25vw, 50vw",
    eager = false,
  }: {
    product: ProductCardItem;
    sizes?: string;
    /** the first card above the fold: its image is fetched first, likely the LCP */
    eager?: boolean;
  } = $props();

  const discount = $derived(
    getDiscountPercentage(product.price, product.strikeThroughPrice),
  );
  const optionCount = $derived(product.variants?.length ?? 0);
</script>

<a
  href={localizeHref(`/products/${product.slug}`)}
  class="group flex flex-col gap-4 rounded-3xl transition-[scale,opacity] duration-150 ease-out outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus motion-safe:active:scale-[0.98] motion-reduce:active:opacity-70"
>
  <div class="relative image-well aspect-square overflow-hidden rounded-3xl">
    <ImageWithFallback
      src={product.thumbnailUrl}
      alt={product.title}
      {sizes}
      priority={eager}
      class="size-full rounded-none border-none bg-transparent transition-[scale] duration-300 ease-out motion-safe:group-hover:scale-[1.03]"
    />
  </div>

  <div class="flex flex-col gap-1 px-1">
    {#if product.trending}
      <p class="text-sm font-medium text-brand-text">
        {m.products_card_trending()}
      </p>
    {/if}
    {#if product.brand.name}
      <p class="text-sm text-muted-foreground">
        <bdi>{product.brand.name}</bdi>
      </p>
    {/if}
    <!-- titles are stored in English; isolated so "Zero 2 (MIC)" keeps its parenthesis in Arabic -->
    <h3 class="line-clamp-2 font-medium text-pretty">
      <bdi>{product.title}</bdi>
    </h3>
    <p class="mt-1 flex flex-wrap items-baseline gap-x-2 tabular-nums">
      <span class="font-medium">{formatCurrency(product.price)}</span>
      {#if discount > 0 && product.strikeThroughPrice}
        <s class="text-sm text-muted-foreground">
          <span class="sr-only">{m.products_card_was()} </span>
          {formatCurrency(product.strikeThroughPrice)}
        </s>
        <!-- beside the price rather than over the photo, which now fills its well -->
        <Badge variant="brand" class="self-center">
          {m.products_card_save({ discount })}
        </Badge>
      {/if}
    </p>
    {#if optionCount > 1}
      <p class="text-sm text-muted-foreground">
        {m.products_card_options({ count: optionCount })}
      </p>
    {/if}
  </div>
</a>
