<script lang="ts">
  import ArrowRightIcon from "~icons/lucide/arrow-right";
  import ImageWithFallback from "#lib/components/image-with-fallback.svelte";
  import MaxWidthWrapper from "#lib/components/max-width-wrapper.svelte";
  import { localizedCopyProps } from "#lib/arabic.ts";
  import { getLocale, localizeHref } from "#lib/i18n/navigation.ts";
  import type { HomePage } from "#lib/landing/home-page.server.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { cn } from "#lib/utils/cn.ts";
  import SectionHeader from "./section-header.svelte";

  type TileLayout = "lead" | "wide" | "compact";

  /** The first category leads once there are three or more; the rest fill a 4-column bento. */
  function tileLayout(index: number, count: number): TileLayout {
    if (count <= 2) return "wide";
    if (index === 0) return "lead";
    if (count === 3 || (count === 4 && index === 1)) return "wide";
    return "compact";
  }

  const tileClassName: Record<TileLayout, string> = {
    lead: "col-span-2 lg:row-span-2",
    wide: "col-span-2",
    compact: "col-span-1",
  };

  let { covers }: { covers: HomePage["covers"] } = $props();

  const locale = getLocale();
</script>

<section class="py-12 md:py-16" aria-labelledby="categories-heading">
  <MaxWidthWrapper class="space-y-12">
    <SectionHeader
      id="categories-heading"
      title={m.landing_categories_title()}
      description={m.landing_categories_description()}
    />

    <ul
      class={cn(
        "grid grid-cols-2 gap-4 md:gap-6",
        covers.length === 1 ? "lg:grid-cols-2" : "lg:grid-cols-4",
      )}
    >
      {#each covers as { category, imageUrl }, index (category.slug)}
        {@const layout = tileLayout(index, covers.length)}
        <li class={tileClassName[layout]}>
          <a
            href={localizeHref(`/categories/${category.slug}`)}
            class={cn(
              "group flex size-full flex-col gap-4 rounded-3xl bg-card p-4 transition-[scale,opacity] duration-150 ease-out outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus motion-safe:active:scale-[0.98] motion-reduce:active:opacity-70 md:p-5",
              layout === "wide" && "sm:flex-row sm:items-stretch",
            )}
          >
            <div
              class={cn(
                "flex items-start justify-between gap-4 p-2",
                layout === "wide" &&
                  "sm:w-2/5 sm:flex-col sm:justify-between sm:p-4",
              )}
            >
              <h3
                class={cn(
                  "text-balance",
                  layout === "lead" ? "text-headline-sm" : "text-title",
                )}
              >
                <bdi {...localizedCopyProps(locale, category.fallback.name)}>
                  {category.name}
                </bdi>
              </h3>
              <span
                class="surface-control flex size-10 shrink-0 items-center justify-center rounded-full"
              >
                <ArrowRightIcon
                  class="size-4 transition-[translate] duration-150 group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5"
                />
              </span>
            </div>

            <div
              class={cn(
                "relative image-well flex-1 overflow-hidden rounded-2xl",
                layout === "lead" && "aspect-square lg:aspect-auto",
                layout === "wide" && "aspect-[4/3]",
                layout === "compact" && "aspect-square",
              )}
            >
              <ImageWithFallback
                src={imageUrl}
                alt=""
                width={800}
                height={800}
                sizes={layout === "compact"
                  ? "(min-width: 1024px) 25vw, 50vw"
                  : "(min-width: 1024px) 40vw, 100vw"}
                class="absolute inset-0 size-full rounded-none border-none bg-transparent transition-[scale] duration-500 ease-out motion-safe:group-hover:scale-[1.04]"
              />
            </div>
          </a>
        </li>
      {/each}
    </ul>
  </MaxWidthWrapper>
</section>
