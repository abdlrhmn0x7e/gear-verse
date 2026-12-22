<script lang="ts">
  import Brands from "#lib/components/landing/brands.svelte";
  import CategoryBento from "#lib/components/landing/category-bento.svelte";
  import Faq from "#lib/components/landing/faq.svelte";
  import Hero from "#lib/components/landing/hero.svelte";
  import MoreProducts from "#lib/components/landing/more-products.svelte";
  import RequestSection from "#lib/components/landing/request-section.svelte";
  import Testimonials from "#lib/components/landing/testimonials.svelte";
  import WhyUs from "#lib/components/landing/why-us.svelte";
  import MaxWidthWrapper from "#lib/components/max-width-wrapper.svelte";
  import Seo from "#lib/components/seo.svelte";
  import TrustPromisesPanel from "#lib/components/trust/trust-promises-panel.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<Seo meta={data.meta} />

<Hero products={data.hero} />

<section class="pb-4 md:pb-8">
  <MaxWidthWrapper>
    <TrustPromisesPanel />
  </MaxWidthWrapper>
</section>

{#if data.more.length > 0}
  <MoreProducts products={data.more} />
{/if}
{#if data.covers.length > 0}
  <CategoryBento covers={data.covers} />
{/if}
<WhyUs pick={data.pick} covers={data.covers} />
{#if data.reviews.length > 0}
  <Testimonials reviews={data.reviews} summary={data.reviewSummary} />
{/if}
<Faq whatsappNumber={data.whatsappNumber} discordUrl={data.discordUrl} />
{#if data.whatsappNumber}
  <RequestSection />
{/if}
{#if data.brands.length > 0}
  <Brands brands={data.brands} />
{/if}
