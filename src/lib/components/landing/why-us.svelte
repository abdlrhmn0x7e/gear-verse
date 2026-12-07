<script lang="ts">
  import { ParaglideMessage } from "@inlang/paraglide-js-svelte";
  import ImageWithFallback from "#lib/components/image-with-fallback.svelte";
  import MaxWidthWrapper from "#lib/components/max-width-wrapper.svelte";
  import { localizedCopyProps } from "#lib/arabic.ts";
  import { getLocale } from "#lib/i18n/navigation.ts";
  import type { HomePage } from "#lib/landing/home-page.server.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { cn } from "#lib/utils/cn.ts";
  import { formatCurrency } from "#lib/utils/format-currency.ts";

  /**
   * The page's one brand panel. Each pillar is a tile carrying its own proof: a real product and price, the actual
   * category shelf, the delivery time. One 12-column grid places the header and the tiles, so the intro sits over the
   * right-hand column it introduces. Plum carries the story, so nothing on it is a button.
   */
  let { pick, covers }: Pick<HomePage, "pick" | "covers"> = $props();

  const locale = getLocale();

  /** Tiles step off the plum panel with a tint of its own text colour; their radius nests inside the panel's p-3. */
  const tile = "bg-brand-solid-foreground/8 flex flex-col rounded-[1.25rem]";

  /** Every tile and the header share one inner inset, so all text in the panel starts on the same edges. */
  const inset = "px-5 sm:px-8";
</script>

<section id="why-us" class="py-12 md:py-16" aria-labelledby="why-us-heading">
  <MaxWidthWrapper>
    <div
      class="grid grid-cols-1 gap-3 rounded-[2rem] bg-brand-solid p-3 text-brand-solid-foreground md:grid-cols-2 lg:grid-cols-12"
    >
      <h2
        id="why-us-heading"
        class={cn(
          inset,
          "pt-7 text-headline-sm text-balance md:col-span-2 md:pt-10 md:text-headline lg:col-span-7 lg:self-end lg:pt-12 lg:pb-8 lg:text-display-sm",
        )}
      >
        {m.landing_whyUs_title()}
      </h2>
      <p
        class={cn(
          inset,
          "pb-4 text-body-lg text-pretty opacity-80 md:col-span-2 md:max-w-xl lg:col-span-5 lg:self-end lg:pt-12 lg:pb-9",
        )}
      >
        {m.landing_whyUs_description()}
      </p>

      {#if pick}
        <div class={cn(tile, "md:col-span-2 lg:col-span-7 lg:row-span-2")}>
          <div
            class={cn(
              inset,
              "flex flex-col gap-5 pt-6 pb-5 sm:flex-row sm:items-start sm:justify-between sm:gap-8 sm:pt-8",
            )}
          >
            <div class="max-w-xs space-y-2">
              <h3 class="text-title">{m.landing_whyUs_worthTitle()}</h3>
              <p class="text-pretty opacity-80">
                {m.landing_whyUs_worthDescription()}
              </p>
            </div>
            <p class="min-w-0 space-y-1 sm:max-w-72 sm:text-end">
              <span
                class="flex flex-row-reverse items-baseline justify-end gap-2 tabular-nums sm:flex-row"
              >
                {#if pick.strikeThroughPrice && pick.strikeThroughPrice > pick.price}
                  <s class="text-sm opacity-70">
                    <span class="sr-only">
                      {`${m.landing_whyUs_was()} `}
                    </span>{formatCurrency(pick.strikeThroughPrice, locale)}
                  </s>
                {/if}
                <span class="text-headline-sm">
                  {formatCurrency(pick.price, locale)}
                </span>
              </span>
              <!-- dir="auto" so a Latin title truncates at its own end on the Arabic page; the rtl: classes keep it on the price's side -->
              <span
                dir="auto"
                class="block truncate text-sm opacity-75 rtl:text-right sm:rtl:text-left"
              >
                {pick.title}
              </span>
            </p>
          </div>
          <div
            class="relative mx-2 mb-2 image-well aspect-[4/3] flex-1 overflow-hidden rounded-[0.75rem] sm:aspect-[16/9] lg:aspect-auto lg:min-h-80"
          >
            <ImageWithFallback
              src={pick.thumbnailUrl}
              alt={pick.title}
              width={960}
              height={960}
              sizes="(min-width: 1024px) 55vw, 100vw"
              class="absolute inset-0 size-full rounded-none border-none bg-transparent"
            />
          </div>
        </div>
      {/if}

      <div
        class={cn(
          tile,
          inset,
          "justify-between gap-6 py-6 sm:py-8 lg:col-span-5",
        )}
      >
        <div class="space-y-2">
          <h3 class="text-title">{m.landing_whyUs_gotYouTitle()}</h3>
          <p class="text-pretty opacity-80">
            {m.landing_whyUs_gotYouDescription()}
          </p>
        </div>
        <p class="text-display-sm tabular-nums">
          <ParaglideMessage message={m.landing_whyUs_days}>
            {#snippet unit({ children })}
              <span class="text-headline-sm opacity-75">
                {@render children?.()}
              </span>
            {/snippet}
          </ParaglideMessage>
        </p>
      </div>

      <div
        class={cn(
          tile,
          inset,
          "justify-between gap-6 py-6 sm:py-8 lg:col-span-5",
        )}
      >
        <div class="space-y-2">
          <h3 class="text-title">{m.landing_whyUs_pickedTitle()}</h3>
          <p class="text-pretty opacity-80">
            {m.landing_whyUs_pickedDescription()}
          </p>
        </div>
        {#if covers.length > 0}
          <ul
            class="grid grid-cols-[repeat(auto-fit,minmax(6rem,1fr))] gap-3"
            aria-label={m.landing_whyUs_categoriesLabel()}
          >
            {#each covers.slice(0, 3) as { category, imageUrl } (category.slug)}
              <li class="min-w-0 space-y-2">
                <div
                  class="relative image-well aspect-[4/3] overflow-hidden rounded-[0.75rem]"
                >
                  <ImageWithFallback
                    src={imageUrl}
                    alt=""
                    width={240}
                    height={240}
                    sizes="(min-width: 1024px) 10vw, 30vw"
                    class="absolute inset-0 size-full rounded-none border-none bg-transparent"
                  />
                </div>
                <p class="truncate text-sm opacity-80">
                  <bdi {...localizedCopyProps(locale, category.fallback.name)}>
                    {category.name}
                  </bdi>
                </p>
              </li>
            {/each}
          </ul>
        {/if}
      </div>
    </div>
  </MaxWidthWrapper>
</section>
