<script lang="ts">
  import ImageWithFallback from "#lib/components/image-with-fallback.svelte";
  import MaxWidthWrapper from "#lib/components/max-width-wrapper.svelte";
  import { localizeHref } from "#lib/i18n/navigation.ts";
  import type { HomePage } from "#lib/landing/home-page.server.ts";
  import { m } from "#lib/paraglide/messages.js";
  import SectionHeader from "./section-header.svelte";

  /** Brands with a live product. */
  let { brands }: { brands: HomePage["brands"] } = $props();
</script>

<section class="py-12 md:py-16" aria-labelledby="brands-heading">
  <MaxWidthWrapper
    class="grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:gap-16"
  >
    <SectionHeader
      id="brands-heading"
      title={m.landing_brands_title()}
      description={m.landing_brands_description()}
    />

    <ul class="grid grid-cols-2 gap-4 sm:grid-cols-3 md:gap-6">
      {#each brands as brand (brand.id)}
        <li>
          <a
            href={localizeHref(`/products?brands=${brand.slug}`)}
            class="group flex flex-col items-center gap-3 rounded-3xl transition-[scale,opacity] duration-150 ease-out outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus motion-safe:active:scale-[0.98] motion-reduce:active:opacity-70"
          >
            <div
              class="image-well aspect-square w-full overflow-hidden rounded-3xl"
            >
              <ImageWithFallback
                src={brand.logo}
                alt=""
                width={320}
                height={320}
                sizes="(min-width: 1024px) 18vw, 50vw"
                class="size-full rounded-none border-none bg-transparent transition-[scale] duration-300 ease-out motion-safe:group-hover:scale-[1.04]"
              />
            </div>
            <bdi class="text-sm font-medium">{brand.name}</bdi>
          </a>
        </li>
      {/each}
    </ul>
  </MaxWidthWrapper>
</section>
