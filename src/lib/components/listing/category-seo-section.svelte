<script lang="ts" module>
  /** A curated category's buying guide, resolved to strings by the load so the copy stays out of the page's JavaScript. */
  export type CategorySeo = {
    guideHeading: string;
    guideBody1: string;
    guideBody2: string;
    relatedCategoriesHeading: string;
    relatedCategories: { slug: string; label: string }[];
    guidesHeading: string;
    guides: { slug: string; title: string }[];
    faqHeading: string;
    faqs: { question: string; answer: string }[];
  };
</script>

<script lang="ts">
  import ArrowDown01Icon from "~icons/hugeicons/arrow-down-01";
  import ArrowRightIcon from "~icons/lucide/arrow-right";
  import { localizeHref } from "#lib/i18n/navigation.ts";

  let { seo }: { seo: CategorySeo } = $props();
</script>

<section
  aria-labelledby="category-guide-heading"
  class="mt-16 space-y-12 border-t pt-12 md:mt-20 md:pt-16"
>
  <div
    class="grid gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-16"
  >
    <div class="space-y-4">
      <h2 id="category-guide-heading" class="text-headline-sm text-balance">
        {seo.guideHeading}
      </h2>
      <p class="text-body-lg text-pretty text-muted-foreground">
        {seo.guideBody1}
      </p>
      <p class="text-pretty text-muted-foreground">{seo.guideBody2}</p>
    </div>

    <div class="space-y-8">
      <div class="space-y-3">
        <h3 class="text-sm font-medium">{seo.relatedCategoriesHeading}</h3>
        <div class="flex flex-wrap gap-2">
          {#each seo.relatedCategories as item (item.slug)}
            <a
              href={localizeHref(`/categories/${item.slug}`)}
              class="inline-flex h-9 items-center rounded-full px-4 text-sm font-medium transition-[scale,background-color] duration-150 ease-out outline-none surface-control focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-safe:active:scale-[0.97]"
            >
              {item.label}
            </a>
          {/each}
        </div>
      </div>

      <div class="space-y-3">
        <h3 class="text-sm font-medium">{seo.guidesHeading}</h3>
        <ul class="space-y-2.5">
          {#each seo.guides as guide (guide.slug)}
            <li>
              <a
                href={localizeHref(`/guides/${guide.slug}`)}
                class="group inline-flex items-center gap-2 text-sm font-medium text-foreground transition-[color] duration-150 outline-none hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                <span class="underline decoration-from-font underline-offset-4">
                  {guide.title}
                </span>
                <ArrowRightIcon
                  class="size-3.5 shrink-0 transition-[translate] duration-150 group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5"
                />
              </a>
            </li>
          {/each}
        </ul>
      </div>
    </div>
  </div>

  <div
    class="grid gap-8 border-t pt-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:gap-16"
  >
    <h3 class="text-title text-balance">{seo.faqHeading}</h3>
    <!-- native details, one open at a time like the accordion it replaces, so the answers ship no JavaScript; the
         styles are the accordion primitive's -->
    <div class="flex w-full flex-col">
      {#each seo.faqs as faq, index (index)}
        <details
          name="category-faq"
          open={index === 0}
          class="group/faq border-b [interpolate-size:allow-keywords] details-content:h-0 details-content:overflow-hidden details-content:transition-[height,content-visibility] details-content:[transition-behavior:allow-discrete] details-content:duration-200 details-content:ease-out open:details-content:h-auto motion-reduce:details-content:transition-none"
        >
          <summary
            class="relative flex cursor-pointer list-none items-center justify-between gap-6 rounded-md py-5 text-start text-base font-medium outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus [&::-webkit-details-marker]:hidden"
          >
            <h3>{faq.question}</h3>
            <ArrowDown01Icon
              stroke-width="1.5"
              class="pointer-events-none ms-auto size-5 shrink-0 text-muted-foreground transition-[rotate] duration-200 ease-out group-open/faq:rotate-180"
            />
          </summary>
          <div class="pt-0 pb-5 text-base text-pretty text-muted-foreground">
            <p>{faq.answer}</p>
          </div>
        </details>
      {/each}
    </div>
  </div>
</section>
