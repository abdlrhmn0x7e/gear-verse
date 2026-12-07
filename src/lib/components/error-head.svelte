<script lang="ts">
  import { otherLocale } from "#lib/i18n/navigation.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { getLocale } from "#lib/paraglide/runtime.js";
  import { SITE_NAME } from "#lib/seo/metadata.ts";

  // "noindex, nofollow" on the per-customer pages (checkout, orders), which share this head
  let { robots = "noindex" }: { robots?: string } = $props();

  // the site's own title and description, kept out of the index, as Next.js rendered its error pages
  const title = m.common_metadata_title();
  const description = m.common_metadata_description();
  const ogLocale = (locale: string) => `${locale}_EG`;
</script>

<svelte:head>
  <title>{title}</title>
  <meta name="robots" content={robots} />
  <meta name="description" content={description} />
  <meta name="application-name" content={SITE_NAME} />
  <meta property="og:title" content={title} />
  <meta property="og:description" content={description} />
  <meta property="og:site_name" content={SITE_NAME} />
  <meta property="og:locale" content={ogLocale(getLocale())} />
  <meta property="og:locale:alternate" content={ogLocale(otherLocale())} />
  <meta property="og:type" content="website" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content={title} />
  <meta name="twitter:description" content={description} />
</svelte:head>
