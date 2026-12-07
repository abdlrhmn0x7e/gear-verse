<script lang="ts">
  import type { MetadataImage, PageMetadata } from "#lib/seo/metadata.ts";
  import { SITE_NAME } from "#lib/seo/metadata.ts";
  import { jsonLdScript } from "#lib/seo/json-ld.ts";

  let {
    meta,
    jsonLd = [],
  }: {
    meta: PageMetadata;
    /** structured data for this page, one script per object */
    jsonLd?: Record<string, unknown>[];
  } = $props();
</script>

<!-- tags in the order Next.js rendered them -->
<svelte:head>
  <title>{meta.title}</title>
  <meta name="description" content={meta.description} />
  <meta name="application-name" content={SITE_NAME} />
  {#if meta.robots}
    <meta
      name="robots"
      content="{meta.robots.index ? 'index' : 'noindex'}, {meta.robots.follow
        ? 'follow'
        : 'nofollow'}"
    />
  {/if}
  <link rel="canonical" href={meta.canonical} />
  {#each meta.alternates as alternate (alternate.hreflang)}
    <link rel="alternate" hreflang={alternate.hreflang} href={alternate.href} />
  {/each}

  <meta property="og:title" content={meta.openGraph.title} />
  <meta property="og:description" content={meta.openGraph.description} />
  <meta property="og:url" content={meta.openGraph.url} />
  <meta property="og:site_name" content={meta.openGraph.siteName} />
  <meta property="og:locale" content={meta.openGraph.locale} />
  {#each meta.openGraph.images as image (image.url)}
    {@render openGraphImage(image)}
  {/each}
  {#each meta.openGraph.alternateLocale as locale (locale)}
    <meta property="og:locale:alternate" content={locale} />
  {/each}
  <meta property="og:type" content={meta.openGraph.type} />

  <meta name="twitter:card" content={meta.twitter.card} />
  <meta name="twitter:title" content={meta.twitter.title} />
  <meta name="twitter:description" content={meta.twitter.description} />
  {#each meta.twitter.images as image (image.url)}
    {@render twitterImage(image)}
  {/each}

  {#each jsonLd as data, index (index)}
    <!-- eslint-disable-next-line svelte/no-at-html-tags -- escaped in jsonLdScript -->
    {@html jsonLdScript(data)}
  {/each}
</svelte:head>

{#snippet openGraphImage(image: MetadataImage)}
  <meta property="og:image" content={image.url} />
  {#if image.width}<meta
      property="og:image:width"
      content={String(image.width)}
    />{/if}
  {#if image.height}<meta
      property="og:image:height"
      content={String(image.height)}
    />{/if}
  {#if image.alt}<meta property="og:image:alt" content={image.alt} />{/if}
{/snippet}

{#snippet twitterImage(image: MetadataImage)}
  <meta name="twitter:image" content={image.url} />
  {#if image.alt}<meta name="twitter:image:alt" content={image.alt} />{/if}
  {#if image.width}<meta
      name="twitter:image:width"
      content={String(image.width)}
    />{/if}
  {#if image.height}<meta
      name="twitter:image:height"
      content={String(image.height)}
    />{/if}
{/snippet}
