<script lang="ts">
  import { ParaglideMessage } from "@inlang/paraglide-js-svelte";
  import CircleCheckBigIcon from "~icons/lucide/circle-check-big";
  import StoreImage from "#lib/components/store-image.svelte";
  import { Badge } from "#lib/components/ui/badge/index.ts";
  import { localizeHref } from "#lib/i18n/navigation.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { getLocale } from "#lib/paraglide/runtime.js";
  import type { ProductReview } from "#lib/reviews/reviews.server.ts";
  import { cn } from "#lib/utils/cn.ts";
  import StarRating from "./star-rating.svelte";

  /** One approved review. Give it a surface with `class`. A review of a whole order always lists its products. */
  let {
    review,
    showProduct = false,
    clamp = false,
    class: className,
  }: {
    review: ProductReview;
    /** names and links the product, where the page isn't that product's own */
    showProduct?: boolean;
    /** cut a long review short, where the full one is a link away */
    clamp?: boolean;
    class?: string;
  } = $props();

  const joint = $derived(review.products.length > 1);

  // Arabic keeps Western digits, as format-currency does; Cairo time, so the server and the browser print one date
  const date = $derived(
    new Intl.DateTimeFormat(getLocale() === "ar" ? "ar-EG-u-nu-latn" : "en", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "Africa/Cairo",
    }).format(review.submittedAt),
  );
</script>

{#snippet productLink(product: ProductReview["products"][number])}
  {#if product.live}
    <a
      href={localizeHref(`/products/${product.slug}#reviews-heading`)}
      class="text-foreground underline decoration-from-font underline-offset-4"
    >
      <bdi>{product.title}</bdi>
    </a>
  {:else}
    <bdi>{product.title}</bdi>
  {/if}
{/snippet}

<article class={cn("flex flex-col gap-5 rounded-3xl p-6", className)}>
  <div class="flex flex-wrap items-center justify-between gap-2">
    <StarRating rating={review.rating} size="sm" />
    <Badge variant="outline">
      {#if review.orderType === "IN_STOCK"}
        {m.products_reviews_inStock()}
      {:else if review.days === null}
        {m.products_reviews_backorder()}
      {:else}
        {m.products_reviews_backorderDays({ count: review.days })}
      {/if}
    </Badge>
  </div>

  <blockquote
    dir="auto"
    class={cn(
      "text-body-lg leading-relaxed text-pretty wrap-anywhere whitespace-pre-line",
      clamp && "line-clamp-8",
    )}
  >
    {review.comment}
  </blockquote>

  {#if review.photos.length > 0}
    <ul class="flex gap-2">
      {#each review.photos as photo, index (photo)}
        <li class="size-20 overflow-hidden rounded-xl">
          <a
            href={photo}
            target="_blank"
            rel="noopener"
            class="block size-full outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus"
          >
            <StoreImage
              src={photo}
              alt={m.products_reviews_photo({
                number: index + 1,
                name: review.name,
              })}
              width={80}
              height={80}
              layout="fixed"
            />
          </a>
        </li>
      {/each}
    </ul>
  {/if}

  {#if review.reply}
    <div class="space-y-1 border-s-2 ps-4 text-sm">
      <p class="font-medium">{m.products_reviews_reply()}</p>
      <p
        dir="auto"
        class="text-pretty wrap-anywhere whitespace-pre-line text-muted-foreground"
      >
        {review.reply}
      </p>
    </div>
  {/if}

  <div class="mt-auto flex flex-col gap-1.5">
    <p class="flex flex-wrap items-center gap-x-2 gap-y-1">
      <span class="font-medium wrap-anywhere"><bdi>{review.name}</bdi></span>
      <span class="text-sm text-muted-foreground">{review.governorate}</span>
      <Badge variant="success">
        <CircleCheckBigIcon />
        {m.products_reviews_verified()}
      </Badge>
    </p>
    <p class="text-sm text-muted-foreground">
      <time datetime={review.submittedAt.toISOString()}>{date}</time>
      {#if joint}
        {m.products_reviews_onOrder()}
      {:else if showProduct && review.products[0]}
        {@const product = review.products[0]}
        <ParaglideMessage
          message={m.products_reviews_onProduct}
          inputs={{ title: product.title }}
        >
          {#snippet link()}{@render productLink(product)}{/snippet}
        </ParaglideMessage>
      {/if}
    </p>
    {#if joint}
      <ul class="space-y-1 text-sm text-muted-foreground">
        {#each review.products as product (product.id)}
          <li class="text-pretty wrap-anywhere">
            {@render productLink(product)}
          </li>
        {/each}
      </ul>
    {/if}
  </div>
</article>
