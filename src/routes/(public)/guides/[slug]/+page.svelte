<script lang="ts">
  import ArrowRightIcon from "~icons/lucide/arrow-right";
  import MaxWidthWrapper from "#lib/components/max-width-wrapper.svelte";
  import ProductCard from "#lib/components/products/product-card.svelte";
  import ProductRowItem from "#lib/components/products/product-row-item.svelte";
  import ProductRow from "#lib/components/products/product-row.svelte";
  import Seo from "#lib/components/seo.svelte";
  import * as Breadcrumb from "#lib/components/ui/breadcrumb/index.ts";
  import { Button } from "#lib/components/ui/button/index.ts";
  import WhatsAppNumberLink from "#lib/components/whatsapp-number-link.svelte";
  import { localizeHref } from "#lib/i18n/navigation.ts";
  import { m } from "#lib/paraglide/messages.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<Seo meta={data.meta} jsonLd={data.jsonLd} />

<MaxWidthWrapper class="pt-28 pb-12 md:pt-36">
  <Breadcrumb.Root class="mb-6">
    <Breadcrumb.List>
      <Breadcrumb.Item>
        <Breadcrumb.Link href={localizeHref("/products")}>
          {m.products_breadcrumbStore()}
        </Breadcrumb.Link>
      </Breadcrumb.Item>
      <Breadcrumb.Separator />
      <Breadcrumb.Item>
        <Breadcrumb.Link href={localizeHref("/guides")}>
          {m.guides_article_breadcrumbGuides()}
        </Breadcrumb.Link>
      </Breadcrumb.Item>
      <Breadcrumb.Separator />
      <Breadcrumb.Item class="min-w-0">
        <Breadcrumb.Page class="truncate">{data.title}</Breadcrumb.Page>
      </Breadcrumb.Item>
    </Breadcrumb.List>
  </Breadcrumb.Root>

  <header class="max-w-2xl space-y-4">
    <h1 class="text-headline-sm text-balance md:text-display-sm">
      {data.title}
    </h1>
    <p class="text-body-lg text-pretty text-muted-foreground">{data.intro}</p>
  </header>

  <article class="typeset mt-10 max-w-2xl">
    {#each data.sections as section (section.heading)}
      <section>
        <h2>{section.heading}</h2>
        <p>{section.body}</p>
      </section>
    {/each}
  </article>

  <div class="mt-12 max-w-2xl space-y-4 rounded-3xl bg-card p-6 md:p-8">
    <h2 class="text-title text-balance">
      {m.guides_article_needHelpHeading()}
    </h2>
    <p class="text-pretty text-muted-foreground">
      {m.guides_article_needHelpBody()}
    </p>
    <div class="flex flex-wrap items-center gap-3 pt-1">
      <Button size="lg" href={localizeHref("/categories/iems")}>
        {m.guides_article_shopIemsCta()}
        <ArrowRightIcon data-icon="inline-end" class="rtl:-scale-x-100" />
      </Button>
      {#if data.whatsappNumber}
        <WhatsAppNumberLink
          number={data.whatsappNumber}
          message={m.common_whatsapp_question()}
          class="surface-control inline-flex h-10 items-center rounded-full px-5 text-sm font-medium tabular-nums outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        />
      {/if}
    </div>
  </div>

  {#if data.featuredProducts.length > 0}
    <section
      aria-labelledby="guide-products-heading"
      class="mt-16 space-y-8 border-t pt-12 md:pt-16"
    >
      <div
        class="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end"
      >
        <div class="space-y-2">
          <h2 id="guide-products-heading" class="text-headline-sm text-balance">
            {m.guides_article_inStockHeading()}
          </h2>
          <p class="text-pretty text-muted-foreground">
            {m.guides_article_inStockDescription()}
          </p>
        </div>
        <a
          href={localizeHref(`/categories/${data.featuredCategorySlug}`)}
          class="group inline-flex items-center gap-1.5 text-sm font-medium text-foreground transition-[color] duration-150 hover:text-primary"
        >
          {m.guides_article_shopCategory()}
          <ArrowRightIcon
            class="size-4 transition-[translate] duration-150 group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5"
          />
        </a>
      </div>

      <ProductRow class="md:grid-cols-2 lg:grid-cols-4">
        {#each data.featuredProducts as product (product.id)}
          <ProductRowItem>
            <ProductCard
              {product}
              sizes="(min-width: 1024px) 25vw, (min-width: 768px) 50vw, 80vw"
            />
          </ProductRowItem>
        {/each}
      </ProductRow>
    </section>
  {/if}

  {#if data.related.length > 0}
    <section
      aria-labelledby="related-guides-heading"
      class="mt-16 space-y-6 border-t pt-12"
    >
      <h2 id="related-guides-heading" class="text-title text-balance">
        {m.guides_article_relatedHeading()}
      </h2>
      <ul class="grid gap-4 md:grid-cols-2">
        {#each data.related as guide (guide.slug)}
          <li>
            <a
              href={localizeHref(`/guides/${guide.slug}`)}
              class="group flex h-full flex-col justify-between gap-4 rounded-3xl bg-card p-6 transition-[scale,opacity] duration-150 ease-out outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus motion-safe:active:scale-[0.99]"
            >
              <div class="space-y-2">
                <h3 class="font-medium text-balance">{guide.title}</h3>
                <p class="text-sm text-pretty text-muted-foreground">
                  {guide.summary}
                </p>
              </div>
              <span
                class="inline-flex items-center gap-1.5 text-sm font-medium"
              >
                {m.guides_index_readGuide()}
                <ArrowRightIcon
                  class="size-3.5 transition-[translate] duration-150 group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5"
                />
              </span>
            </a>
          </li>
        {/each}
      </ul>
    </section>
  {/if}
</MaxWidthWrapper>
