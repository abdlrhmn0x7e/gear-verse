<script lang="ts" module>
  import type { ProductCardItem } from "./product-card.svelte";

  export type ProductDetailsData = {
    product: {
      id: number;
      title: string;
      price: number;
      strikeThroughPrice: number | null;
      summary: string;
      fallback: { summary: boolean; description: boolean };
      published: boolean;
      condition: "NEW" | "USED" | "REFURBISHED";
      allowBackorder: boolean;
      comingSoon: boolean;
      stock: number | null;
      brand: { name: string | null; logoUrl: string | null };
      variants: SelectableVariant[];
      options: { name: string; values: string[] }[];
      thumbnailUrl: string;
      media: string[];
    };
    categoryPath: {
      id: number;
      slug: string;
      name: string;
      fallback?: { name?: boolean } | null;
    }[];
    descriptionHtml: string | null;
    related: ProductCardItem[];
  };

  /** Per related-product count: how many grid columns the store tile spans to finish the row (3 columns from md, 4
   * from xl). With three products the md row is already full, so the tile only joins the row at xl. */
  const STORE_TILE_SPAN: Record<number, string> = {
    1: "md:col-span-2 xl:col-span-3",
    2: "md:col-span-1 xl:col-span-2",
    3: "md:hidden xl:col-span-1 xl:block",
  };

  const inlineLinkClass =
    "text-foreground underline decoration-from-font underline-offset-4";
</script>

<script lang="ts">
  import { ParaglideMessage } from "@inlang/paraglide-js-svelte";
  import type { Snippet } from "svelte";
  import ArrowDown01Icon from "~icons/hugeicons/arrow-down-01";
  import AwardIcon from "~icons/lucide/award";
  import EyeIcon from "~icons/lucide/eye";
  import PackageIcon from "~icons/lucide/package";
  import Undo2Icon from "~icons/lucide/undo-2";
  import { PUBLIC_APP_URL } from "$app/env/public";
  import ImageWithFallback from "#lib/components/image-with-fallback.svelte";
  import MaxWidthWrapper from "#lib/components/max-width-wrapper.svelte";
  import PayOnDelivery from "#lib/components/payment/pay-on-delivery.svelte";
  import ProductDescription from "#lib/components/product-description.svelte";
  import ReviewSummary from "#lib/components/reviews/review-summary.svelte";
  import TrustPromisesPanel from "#lib/components/trust/trust-promises-panel.svelte";
  import * as Alert from "#lib/components/ui/alert/index.ts";
  import { Badge } from "#lib/components/ui/badge/index.ts";
  import * as Breadcrumb from "#lib/components/ui/breadcrumb/index.ts";
  import { localizedCopyProps } from "#lib/arabic.ts";
  import { localizeHref } from "#lib/i18n/navigation.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { getLocale } from "#lib/paraglide/runtime.js";
  import {
    ProductSelection,
    setProductSelection,
    type SelectableVariant,
  } from "#lib/products/selection.svelte.ts";
  import { summarizeRatings } from "#lib/reviews/review.ts";
  import { BACKORDER_LEAD_DAYS } from "#lib/utils/cart-stock.ts";
  import { cn } from "#lib/utils/cn.ts";
  import { formatWhatsAppNumber, whatsAppLink } from "#lib/whatsapp.ts";
  import ProductCard from "./product-card.svelte";
  import ProductGallery from "./product-gallery.svelte";
  import ProductRowItem from "./product-row-item.svelte";
  import ProductRow from "./product-row.svelte";
  import ProductVariantSelector from "./product-variant-selector.svelte";
  import PurchasePanel from "./purchase-panel.svelte";
  import StoreTile from "./store-tile.svelte";

  /**
   * The product page's body, shared by the live page and the admin preview. Render it inside `{#key product.id}`: the
   * variant selection is made once, for the product it opens with.
   */
  let {
    product,
    categoryPath,
    descriptionHtml,
    related,
    slug,
    whatsappNumber,
    preview = false,
    ratings,
    reviews,
    class: className,
  }: ProductDetailsData & {
    slug: string;
    whatsappNumber: string | null;
    /** The admin preview: drafts render too, without the buying controls. */
    preview?: boolean;
    /** the product's own reviews, summed up under its title with a link to them */
    ratings: { rating: number }[];
    reviews?: Snippet;
    class?: string;
  } = $props();

  // svelte-ignore state_referenced_locally
  const selection = new ProductSelection(product);
  setProductSelection(selection);
  /** out of stock and sourced on order, so the delivery promises give the sourcing time instead of 1–2 days */
  const backorder = $derived(selection.stock.kind === "backorder");

  const locale = getLocale();
  const tileSpan = $derived(STORE_TILE_SPAN[related.length]);
</script>

{#snippet whatsAppNumberLink(message: string, linkClass: string)}
  {#if whatsappNumber}
    <a
      href={whatsAppLink(whatsappNumber, message)}
      target="_blank"
      rel="noopener"
      aria-label="WhatsApp {formatWhatsAppNumber(whatsappNumber)}"
      class={cn(
        "rounded-sm whitespace-nowrap outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
        linkClass,
      )}
    >
      <span dir="ltr">{formatWhatsAppNumber(whatsappNumber)}</span>
    </a>
  {/if}
{/snippet}

<MaxWidthWrapper class={cn("@container flex flex-col gap-8", className)}>
  {#if preview}
    <!-- admin-only copy, English on Arabic pages too -->
    <Alert.Root role="note" dir="ltr">
      <EyeIcon />
      <Alert.Title>Preview. Only admins can see this page.</Alert.Title>
      {#if !product.published}
        <Alert.Description>
          This product is a draft. Customers can't see it until you publish it.
        </Alert.Description>
      {/if}
    </Alert.Root>
  {/if}

  <Breadcrumb.Root>
    <Breadcrumb.List>
      <Breadcrumb.Item>
        <Breadcrumb.Link href={localizeHref("/products")}>
          {m.products_breadcrumbStore()}
        </Breadcrumb.Link>
      </Breadcrumb.Item>
      <!-- the whole path, root first, not just the leaf category -->
      {#each categoryPath as node (node.id)}
        <Breadcrumb.Separator />
        <Breadcrumb.Item>
          <Breadcrumb.Link href={localizeHref(`/categories/${node.slug}`)}>
            <bdi {...localizedCopyProps(locale, node.fallback?.name)}>
              {node.name}
            </bdi>
          </Breadcrumb.Link>
        </Breadcrumb.Item>
      {/each}
      <Breadcrumb.Separator />
      <Breadcrumb.Item class="min-w-0">
        <Breadcrumb.Page dir="auto" class="truncate">
          {product.title}
        </Breadcrumb.Page>
      </Breadcrumb.Item>
    </Breadcrumb.List>
  </Breadcrumb.Root>

  <div
    class="grid gap-10 @4xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] @4xl:gap-16"
  >
    <ProductGallery
      media={[product.thumbnailUrl, ...product.media]}
      variantPhotos={product.variants.length > 1
        ? product.variants.map((variant) => variant.thumbnailUrl ?? "")
        : []}
      title={product.title}
    />

    <div class="flex flex-col gap-8">
      <div class="flex flex-col gap-4">
        {#if product.brand.name}
          <div class="flex items-center gap-2 text-sm text-muted-foreground">
            <ImageWithFallback
              src={product.brand.logoUrl}
              alt=""
              width={48}
              height={48}
              class="size-6 rounded-full border-none bg-white"
            />
            <bdi>{product.brand.name}</bdi>
          </div>
        {/if}
        <!-- titles and summaries are stored in English; isolated so their punctuation stays put in Arabic -->
        <h1
          class="text-headline-sm text-balance md:text-[2.5rem] md:leading-[1.1]"
        >
          <bdi>{product.title}</bdi>
        </h1>
        {#if ratings.length > 0}
          <a
            href="#reviews-heading"
            class="flex w-fit items-center gap-2 rounded-sm py-1 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            <ReviewSummary {...summarizeRatings(ratings)} />
          </a>
        {/if}
        <!-- Google wants a used or refurbished item's condition on the page too -->
        {#if product.condition !== "NEW"}
          <Badge variant="secondary">
            {product.condition === "USED"
              ? m.products_details_used()
              : m.products_details_refurbished()}
          </Badge>
        {/if}
        {#if product.summary}
          <p
            dir="auto"
            class="text-body-lg text-pretty text-muted-foreground"
            {...localizedCopyProps(locale, product.fallback.summary)}
          >
            {product.summary}
          </p>
        {/if}
      </div>

      {#if product.variants.length > 0}
        <ProductVariantSelector />
      {/if}

      <PurchasePanel
        productId={product.id}
        productTitle={product.title}
        price={product.price}
        strikeThroughPrice={product.strikeThroughPrice}
        showActions={!preview}
      />

      {#if !preview && whatsappNumber}
        <p class="-mt-4 px-1 text-sm text-pretty text-muted-foreground">
          <ParaglideMessage message={m.products_details_questions}>
            {#snippet link()}
              {@render whatsAppNumberLink(
                m.products_details_questionMessage({
                  title: product.title,
                  url: new URL(`/products/${slug}`, PUBLIC_APP_URL).href,
                }),
                "font-medium tabular-nums text-foreground underline decoration-from-font underline-offset-4",
              )}
            {/snippet}
          </ParaglideMessage>
        </p>
      {/if}

      <PayOnDelivery class="px-1" />

      <!-- condensed from the FAQ answers, so the product page repeats policies the store already states -->
      <div class="flex w-full flex-col border-t">
        {@render policy(
          "delivery",
          PackageIcon,
          m.products_policies_deliveryTitle(),
          deliveryBody,
        )}
        {@render policy(
          "authenticity",
          AwardIcon,
          m.products_policies_authenticityTitle(),
          authenticityBody,
        )}
        {@render policy(
          "returns",
          Undo2Icon,
          m.products_policies_returnsTitle(),
          returnsBody,
        )}
      </div>
    </div>
  </div>

  <TrustPromisesPanel {backorder} comingSoon={product.comingSoon} />

  <section
    aria-labelledby="details-heading"
    class="grid gap-8 border-t pt-12 md:pt-16 @4xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] @4xl:gap-16"
  >
    <h2 id="details-heading" class="text-headline-sm text-balance">
      {m.products_details_heading()}
    </h2>
    <ProductDescription
      html={descriptionHtml}
      english={product.fallback.description}
    />
  </section>

  {#if reviews}
    <div class="border-t pt-12 md:pt-16">
      {@render reviews()}
    </div>
  {/if}

  {#if related.length > 0}
    <section
      aria-labelledby="related-heading"
      class="space-y-10 border-t pt-12 md:pt-16"
    >
      <h2 id="related-heading" class="text-headline-sm text-balance">
        {m.products_details_related()}
      </h2>
      <!-- a size container, so the spanning store tile can be exactly one card-image tall -->
      <ProductRow class="@container/related md:grid-cols-3 xl:grid-cols-4">
        {#each related as item (item.id)}
          <ProductRowItem>
            <ProductCard
              product={item}
              sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 80vw"
            />
          </ProductRowItem>
        {/each}
        {#if tileSpan}
          <ProductRowItem class={tileSpan}>
            <StoreTile
              class="md:aspect-auto md:h-[calc((100cqw-3rem)/3)] xl:h-[calc((100cqw-4.5rem)/4)]"
            />
          </ProductRowItem>
        {/if}
      </ProductRow>
    </section>
  {/if}
</MaxWidthWrapper>

{#snippet policy(
  value: string,
  Icon: typeof PackageIcon,
  title: string,
  body: Snippet,
)}
  <!-- native details, one open at a time like the accordion it replaces, so the rows ship no JavaScript; the styles are
       the accordion primitive's -->
  <details
    name="policies"
    id="policy-{value}"
    class="group/policy border-b [interpolate-size:allow-keywords] details-content:h-0 details-content:overflow-hidden details-content:transition-[height,content-visibility] details-content:[transition-behavior:allow-discrete] details-content:duration-200 details-content:ease-out open:details-content:h-auto motion-reduce:details-content:transition-none"
  >
    <summary
      class="relative flex cursor-pointer list-none items-center justify-between gap-6 rounded-md py-5 text-start text-base font-medium outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus [&::-webkit-details-marker]:hidden"
    >
      <h3 class="flex items-center gap-3">
        <Icon
          class="size-5 shrink-0 text-muted-foreground"
          stroke-width="1.5"
        />
        {title}
      </h3>
      <ArrowDown01Icon
        stroke-width="1.5"
        class="pointer-events-none ms-auto size-5 shrink-0 text-muted-foreground transition-[rotate] duration-200 ease-out group-open/policy:rotate-180"
      />
    </summary>
    <!-- the answer lines up with the title, past the icon -->
    <div
      class="ps-8 pt-0 pb-5 text-base text-pretty text-muted-foreground [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground [&_p:not(:last-child)]:mb-4"
    >
      {@render body()}
    </div>
  </details>
{/snippet}

{#snippet deliveryBody()}
  <p>
    {product.comingSoon
      ? m.products_stock_comingSoonNote()
      : backorder
        ? m.products_stock_backorderNote({ days: BACKORDER_LEAD_DAYS })
        : m.products_policies_deliveryBody()}
  </p>
  <p>
    <a href={localizeHref("/shipping")} class={inlineLinkClass}>
      {m.info_shipping_title()}
    </a>
  </p>
{/snippet}

{#snippet authenticityBody()}
  <p>{m.products_policies_authenticityBody()}</p>
{/snippet}

{#snippet returnsBody()}
  <p>
    <ParaglideMessage
      message={m.products_policies_returnsBody}
      inputs={{ hasWhatsApp: String(Boolean(whatsappNumber)) }}
    >
      {#snippet link()}
        {@render whatsAppNumberLink(
          m.common_whatsapp_reportIssue(),
          `${inlineLinkClass} tabular-nums`,
        )}
      {/snippet}
    </ParaglideMessage>
  </p>
  {#if backorder || product.comingSoon}
    <p>{m.returns_backorder()}</p>
  {/if}
  <p>
    <a href={localizeHref("/returns")} class={inlineLinkClass}>
      {m.products_policies_returnsLink()}
    </a>
  </p>
{/snippet}
