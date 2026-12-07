<script lang="ts">
  import ArrowRightIcon from "~icons/lucide/arrow-right";
  import MaxWidthWrapper from "#lib/components/max-width-wrapper.svelte";
  import Seo from "#lib/components/seo.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { localizeHref } from "#lib/i18n/navigation.ts";
  import { m } from "#lib/paraglide/messages.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<Seo meta={data.meta} jsonLd={data.jsonLd} />

<MaxWidthWrapper class="pt-28 pb-12 md:pt-36">
  <header
    class="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end"
  >
    <div class="max-w-2xl space-y-3">
      <h1 class="text-headline-sm text-balance md:text-display-sm">
        {m.guides_index_title()}
      </h1>
      <p class="text-body-lg text-pretty text-muted-foreground">
        {m.guides_index_description()}
      </p>
    </div>

    <Button size="lg" href={localizeHref("/categories/iems")}>
      {m.guides_index_shopIems()}
      <ArrowRightIcon data-icon="inline-end" class="rtl:-scale-x-100" />
    </Button>
  </header>

  <ul class="mt-12 grid gap-6 md:grid-cols-3">
    {#each data.guides as guide (guide.slug)}
      <li>
        <a
          href={localizeHref(`/guides/${guide.slug}`)}
          class="group flex h-full flex-col justify-between gap-6 rounded-3xl bg-card p-6 transition-[scale,opacity] duration-150 ease-out outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus motion-safe:active:scale-[0.99] motion-reduce:active:opacity-70 md:p-7"
        >
          <div class="space-y-3">
            <h2 class="text-title text-balance">{guide.title}</h2>
            <p class="text-sm/relaxed text-pretty text-muted-foreground">
              {guide.summary}
            </p>
          </div>

          <span
            class="inline-flex items-center gap-2 text-sm font-medium text-foreground"
          >
            {m.guides_index_readGuide()}
            <ArrowRightIcon
              class="size-4 transition-[translate] duration-150 group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5"
            />
          </span>
        </a>
      </li>
    {/each}
  </ul>
</MaxWidthWrapper>
