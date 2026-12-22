<script lang="ts">
  import ArrowRightIcon from "~icons/lucide/arrow-right";
  import ArrowUpRightIcon from "~icons/lucide/arrow-up-right";
  import CircleAlertIcon from "~icons/lucide/circle-alert";
  import CircleXIcon from "~icons/lucide/circle-x";
  import CopyIcon from "~icons/lucide/copy";
  import EllipsisIcon from "~icons/lucide/ellipsis";
  import PackageXIcon from "~icons/lucide/package-x";
  import PencilIcon from "~icons/lucide/pencil";
  import PowerOffIcon from "~icons/lucide/power-off";
  import RadioTowerIcon from "~icons/lucide/radio-tower";
  import StarIcon from "~icons/lucide/star";
  import Trash2Icon from "~icons/lucide/trash-2";
  import XIcon from "~icons/lucide/x";
  import { MediaQuery } from "svelte/reactivity";
  import { Clipboard } from "#lib/admin/clipboard.svelte.ts";
  import { localizeHref } from "#lib/i18n/navigation.ts";
  import { routing } from "#lib/i18n/routing.ts";
  import { productReviewPath } from "#lib/orders/review-links.ts";
  import { invalidateAll } from "$app/navigation";
  import type { productsQuery } from "#lib/admin/list-queries.ts";
  import DeleteProductDialog from "#lib/components/admin/products/delete-product-dialog.svelte";
  import PublishProductDialog from "#lib/components/admin/products/publish-product-dialog.svelte";
  import ImageWithFallback from "#lib/components/image-with-fallback.svelte";
  import ProductDescription from "#lib/components/product-description.svelte";
  import { getDiscountPercentage } from "#lib/products/stock.ts";
  import type { QueryState } from "#lib/query-state.svelte.ts";
  import * as Accordion from "#lib/components/ui/accordion/index.ts";
  import { Badge } from "#lib/components/ui/badge/index.ts";
  import { Button, buttonVariants } from "#lib/components/ui/button/index.ts";
  import * as Drawer from "#lib/components/ui/drawer/index.ts";
  import * as DropdownMenu from "#lib/components/ui/dropdown-menu/index.ts";
  import * as Empty from "#lib/components/ui/empty/index.ts";
  import { Skeleton } from "#lib/components/ui/skeleton/index.ts";
  import { toast } from "#lib/components/ui/toast/index.ts";
  import { cn } from "#lib/utils/cn.ts";
  import { formatCurrency } from "#lib/utils/format-currency.ts";
  import ProductReviews from "./product-reviews.svelte";
  import ProductSummaryGallery from "./product-summary-gallery.svelte";
  import type { PageData } from "./$types";

  /** The product in `?slug=`, loaded on the server; a row click opens it at once and shows a skeleton until it lands. */
  let {
    params,
    summary,
  }: {
    params: QueryState<typeof productsQuery>;
    summary: PageData["summary"];
  } = $props();

  const mobile = new MediaQuery("max-width: 767px");
  // the last product shown must not stand in for the one still loading
  const current = $derived(
    !!params.slug && summary?.slug === params.slug ? summary : null,
  );

  let dialog = $state<"publish" | "delete" | null>(null);

  type StockLevel = "out" | "low" | "ok";
  const stockLevel = (quantity: number, lowStockThreshold: number): StockLevel =>
    quantity <= 0 ? "out" : quantity <= lowStockThreshold ? "low" : "ok";

  const view = $derived.by(() => {
    if (!current?.product) return null;
    const { product, reviews, lowStockThreshold } = current;
    const hasVariants = product.variants.length > 0;
    const stockRows = hasVariants
      ? product.variants.map((variant) => ({
          key: variant.id,
          label: Object.values(variant.options)
            .map((option) => option.value)
            .join(" / "),
          thumbnailUrl: variant.thumbnailUrl,
          price: variant.overridePrice,
          quantity: variant.stock ?? 0,
        }))
      : [
          {
            key: 0,
            label: "Units in stock",
            thumbnailUrl: null,
            price: null,
            quantity: product.stock ?? 0,
          },
        ];
    const levels = stockRows.map((row) =>
      stockLevel(row.quantity, lowStockThreshold),
    );
    const variantPrices = product.variants.map(
      (variant) => variant.overridePrice ?? product.price,
    );
    return {
      hasVariants,
      stockRows,
      levels,
      photos: [product.thumbnailUrl, ...product.media].filter(
        Boolean,
      ) as string[],
      discount: getDiscountPercentage(product.price, product.strikeThroughPrice),
      totalStock: stockRows.reduce((sum, row) => sum + row.quantity, 0),
      outCount: levels.filter((level) => level === "out").length,
      lowCount: levels.filter((level) => level === "low").length,
      minPrice: Math.min(product.price, ...variantPrices),
      maxPrice: Math.max(product.price, ...variantPrices),
      averageRating:
        reviews.length > 0
          ? reviews.reduce((sum, review) => sum + review.rating, 0) /
            reviews.length
          : null,
    };
  });

  const reviewClipboard = new Clipboard();

  function copyLink(slug: string) {
    void navigator.clipboard.writeText(
      `${window.location.origin}/products/${slug}`,
    );
    toast.success("Product link copied to clipboard");
  }
</script>

{#snippet heading(title: string, caption?: string)}
  <div class="flex flex-col gap-0.5">
    <h3 class="text-base font-medium">{title}</h3>
    {#if caption}
      <p class="text-sm text-pretty text-muted-foreground">{caption}</p>
    {/if}
  </div>
{/snippet}

{#snippet stat(label: string, value: string)}
  <div class="flex flex-col gap-1 rounded-2xl bg-input-background p-4">
    <dt class="text-sm text-muted-foreground">{label}</dt>
    <dd class="text-lg font-medium tabular-nums">{value}</dd>
  </div>
{/snippet}

{#snippet skeleton()}
  <Drawer.Header class="gap-2">
    <Drawer.Title class="sr-only">Loading product</Drawer.Title>
    <Drawer.Description class="sr-only">
      The product summary is loading.
    </Drawer.Description>
    <Skeleton class="h-5 w-20 rounded-full" />
    <Skeleton class="h-7 w-3/4" />
    <Skeleton class="h-4 w-1/2" />
  </Drawer.Header>
  <Drawer.Body class="flex flex-col gap-8">
    <Skeleton class="aspect-[4/3] w-full rounded-3xl" />
    <Skeleton class="h-9 w-40" />
    <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {#each { length: 4 }, index (index)}
        <Skeleton class="h-20 rounded-2xl" />
      {/each}
    </div>
    <Skeleton class="h-40 rounded-2xl" />
  </Drawer.Body>
  <Drawer.Footer class="flex-row justify-end">
    <Skeleton class="size-9 rounded-full" />
    <Skeleton class="h-9 w-32 rounded-full" />
    <Skeleton class="h-9 w-32 rounded-full" />
  </Drawer.Footer>
{/snippet}

<Drawer.Root
  bind:open={
    () => !!params.slug, (open) => !open && params.set({ id: null, slug: null })
  }
  swipeDirection={mobile.current ? "down" : "right"}
>
  <Drawer.Content>
    {#if !current}
      {@render skeleton()}
    {:else if !current.product || !view}
      <Drawer.Header>
        <Drawer.Title class="sr-only">Product not found</Drawer.Title>
        <Drawer.Description class="sr-only">
          This product no longer exists.
        </Drawer.Description>
      </Drawer.Header>
      <Drawer.Body class="flex items-center justify-center">
        <Empty.Root>
          <Empty.Header>
            <Empty.Media variant="icon"><PackageXIcon /></Empty.Media>
            <Empty.Title>Product not found</Empty.Title>
            <Empty.Description>
              It may have been deleted. Close this panel to go back to the list.
            </Empty.Description>
          </Empty.Header>
        </Empty.Root>
      </Drawer.Body>
    {:else}
      {@const { product, stats, reviews, categoryPath } = current}
      {@const storePath = `/products/${current.slug}`}
      <Drawer.Header
        class="flex-row items-start gap-4 text-start group-data-[side=bottom]/drawer-content:text-start"
      >
        <div class="flex min-w-0 flex-1 flex-col gap-2">
          <div class="flex flex-wrap items-center gap-2">
            {#if product.published}
              <Badge variant="success">Published</Badge>
            {:else}
              <Badge variant="outline">Draft</Badge>
            {/if}
            {#if view.outCount > 0}
              <Badge variant="error">
                <CircleXIcon />
                {view.hasVariants ? `${view.outCount} out of stock` : "Out of stock"}
              </Badge>
            {/if}
            {#if view.lowCount > 0}
              <Badge variant="warning">
                <CircleAlertIcon />
                {view.hasVariants ? `${view.lowCount} low on stock` : "Low on stock"}
              </Badge>
            {/if}
          </div>

          <Drawer.Title class="text-xl leading-snug font-medium text-balance">
            {product.title}
          </Drawer.Title>

          <!-- a div, since the brand logo renders block elements a <p> can't hold -->
          <Drawer.Description class="flex flex-wrap items-center gap-x-2 gap-y-1">
            {#snippet render({ props })}
              <div {...props}>
                {#if product.brand.name}
                  <span class="flex items-center gap-1.5 text-foreground">
                    <ImageWithFallback
                      src={product.brand.logoUrl}
                      alt=""
                      width={40}
                      height={40}
                      class="size-5 rounded-full border-none bg-white [&_img]:object-contain"
                    />
                    {product.brand.name}
                  </span>
                {/if}
                {#if product.brand.name && categoryPath.length > 0}
                  <span aria-hidden="true">·</span>
                {/if}
                {#if categoryPath.length > 0}
                  <span>{categoryPath.join(" › ")}</span>
                {/if}
              </div>
            {/snippet}
          </Drawer.Description>
        </div>

        <Drawer.Close
          class={buttonVariants({
            variant: "ghost",
            size: "icon",
            class: "-me-2 -mt-1",
          })}
          aria-label="Close"
        >
          <XIcon />
        </Drawer.Close>
      </Drawer.Header>

      <Drawer.Body class="flex flex-col gap-10">
        <ProductSummaryGallery photos={view.photos} title={product.title} />

        <section aria-label="Pricing" class="flex flex-col gap-2">
          <p class="flex flex-wrap items-baseline gap-x-3 gap-y-1 tabular-nums">
            <span class="text-3xl font-medium tracking-tight">
              {formatCurrency(product.price, "en")}
            </span>
            {#if view.discount > 0}
              <s class="text-lg text-muted-foreground">
                <span class="sr-only">Was </span>
                {formatCurrency(product.strikeThroughPrice!, "en")}
              </s>
              <Badge variant="brand" class="self-center">
                Save {view.discount}%
              </Badge>
            {/if}
          </p>
          {#if view.minPrice !== view.maxPrice}
            <p class="text-sm text-muted-foreground tabular-nums">
              Variants sell for {formatCurrency(view.minPrice, "en")} to
              {formatCurrency(view.maxPrice, "en")}
            </p>
          {/if}
          {#if product.summary}
            <p class="mt-2 text-pretty text-muted-foreground">
              {product.summary}
            </p>
          {/if}
        </section>

        <section class="flex flex-col gap-3">
          <div class="flex items-end justify-between gap-4">
            {@render heading(
              "Performance",
              "All time, leaving out cancelled and refunded orders",
            )}
          </div>
          <dl class="grid grid-cols-2 gap-3">
            {@render stat("Units sold", stats.unitsSold.toLocaleString())}
            {@render stat("Revenue", formatCurrency(stats.revenue, "en"))}
            {@render stat("Orders", stats.orders.toLocaleString())}
            <div class="flex flex-col gap-1 rounded-2xl bg-input-background p-4">
              <dt class="text-sm text-muted-foreground">Rating</dt>
              <dd class="text-lg font-medium tabular-nums">
                {#if view.averageRating === null}
                  <span class="text-muted-foreground">None yet</span>
                {:else}
                  <span class="flex items-center gap-1">
                    {view.averageRating.toFixed(1)}
                    <StarIcon
                      aria-hidden="true"
                      class="size-4 fill-rating text-rating-edge"
                      stroke-width="1.5"
                    />
                    <span class="text-sm font-normal text-muted-foreground">
                      ({reviews.length})
                    </span>
                  </span>
                {/if}
              </dd>
            </div>
          </dl>
        </section>

        <section class="flex flex-col gap-3">
          <div class="flex items-end justify-between gap-4">
            {@render heading(
              "Stock",
              view.hasVariants
                ? `${view.totalStock.toLocaleString()} units across ${view.stockRows.length} variants`
                : undefined,
            )}
            <a
              href="/admin/inventory?inventorySearch={encodeURIComponent(product.title)}"
              class={buttonVariants({ variant: "ghost", size: "sm", class: "-me-3" })}
            >
              Manage inventory
              <ArrowRightIcon data-icon="inline-end" />
            </a>
          </div>
          <ul class="divide-y rounded-2xl bg-input-background">
            {#each view.stockRows as row, index (row.key)}
              {@const level = view.levels[index]}
              <li class="flex items-center gap-3 p-3">
                {#if view.hasVariants}
                  <div class="image-well size-11 shrink-0 overflow-hidden rounded-xl">
                    <ImageWithFallback
                      src={row.thumbnailUrl ?? product.thumbnailUrl}
                      alt=""
                      width={88}
                      height={88}
                      class="size-full rounded-none border-none bg-transparent p-1 [&_img]:object-contain"
                    />
                  </div>
                {/if}
                <div class="flex min-w-0 flex-1 flex-col">
                  <span class="truncate font-medium">{row.label}</span>
                  {#if row.price !== null && row.price !== product.price}
                    <span class="text-sm text-muted-foreground tabular-nums">
                      {formatCurrency(row.price, "en")}
                    </span>
                  {/if}
                </div>
                {#if level === "out"}
                  <Badge variant="error">Out of stock</Badge>
                {:else if level === "low"}
                  <Badge variant="warning">Low</Badge>
                {/if}
                <span
                  class={cn(
                    "min-w-8 text-end font-medium tabular-nums",
                    level === "out" && "text-muted-foreground",
                  )}
                >
                  {row.quantity.toLocaleString()}
                </span>
              </li>
            {/each}
          </ul>
        </section>

        <Accordion.Root type="single" class="-my-5">
          <Accordion.Item value="description" class="border-b-0">
            <Accordion.Trigger>Description</Accordion.Trigger>
            <Accordion.Content class="text-foreground">
              <ProductDescription html={current.descriptionHtml} class="m-0" />
            </Accordion.Content>
          </Accordion.Item>
        </Accordion.Root>

        <section class="flex flex-col gap-3">
          <div class="flex items-end justify-between gap-4">
            {@render heading(
              "Reviews",
              reviews.length > 0
                ? `${reviews.length.toLocaleString()} ${reviews.length === 1 ? "review" : "reviews"}`
                : undefined,
            )}
          </div>
          {#if product.published}
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-sm text-muted-foreground">Copy review link</span>
              {#each routing.locales as locale (locale)}
                <Button
                  size="xs"
                  variant="outline"
                  onclick={() => reviewClipboard.copy(
                    new URL(localizeHref(productReviewPath(current.slug), { locale }), window.location.origin).href,
                    { success: "Review link copied", error: "Couldn’t copy the link. Try again." },
                  )}
                >
                  <CopyIcon />
                  {locale === "ar" ? "Arabic" : "English"}
                </Button>
              {/each}
            </div>
          {/if}
          <ProductReviews {reviews} />
        </section>
      </Drawer.Body>

      <Drawer.Footer class="flex-row flex-wrap items-center gap-2">
        <DropdownMenu.Root>
          <DropdownMenu.Trigger>
            {#snippet child({ props })}
              <Button {...props} variant="outline" size="icon" aria-label="More actions">
                <EllipsisIcon />
              </Button>
            {/snippet}
          </DropdownMenu.Trigger>
          <DropdownMenu.Content align="start" side="top">
            <DropdownMenu.Item onSelect={() => copyLink(current.slug)}>
              <CopyIcon />
              Copy product link
            </DropdownMenu.Item>
            <DropdownMenu.Item onSelect={() => (dialog = "publish")}>
              {#if product.published}<PowerOffIcon />{:else}<RadioTowerIcon />{/if}
              {product.published ? "Unpublish product" : "Publish product"}
            </DropdownMenu.Item>
            <DropdownMenu.Separator />
            <DropdownMenu.Item variant="destructive" onSelect={() => (dialog = "delete")}>
              <Trash2Icon />
              Delete product
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Root>

        <!-- drafts 404 on the store, so they open the admin-only preview instead -->
        <a
          href={product.published ? storePath : `${storePath}/preview`}
          target="_blank"
          rel="noopener"
          class={buttonVariants({ variant: "outline", class: "ms-auto max-sm:flex-1" })}
        >
          {product.published ? "View on store" : "Preview on store"}
          <ArrowUpRightIcon data-icon="inline-end" />
        </a>

        <!-- on a phone the three don't fit one row, so Edit wraps to a full-width row of its own -->
        <a
          href="/admin/products/{product.id}"
          class={buttonVariants({ class: "max-sm:flex-1" })}
        >
          <PencilIcon data-icon="inline-start" />
          Edit product
        </a>

        <PublishProductDialog
          id={product.id}
          published={product.published}
          bind:open={
            () => dialog === "publish", (open) => (dialog = open ? "publish" : null)
          }
          onDone={() => void invalidateAll()}
        />
        <DeleteProductDialog
          id={product.id}
          bind:open={
            () => dialog === "delete", (open) => (dialog = open ? "delete" : null)
          }
          onDeleted={() => void params.set({ id: null, slug: null })}
        />
      </Drawer.Footer>
    {/if}
  </Drawer.Content>
</Drawer.Root>
