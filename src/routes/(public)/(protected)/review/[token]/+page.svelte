<script lang="ts">
  import { tick } from "svelte";
  import ArrowUpRightIcon from "~icons/lucide/arrow-up-right";
  import ImageWithFallback from "#lib/components/image-with-fallback.svelte";
  import MaxWidthWrapper from "#lib/components/max-width-wrapper.svelte";
  import ReviewForm from "#lib/components/reviews/review-form.svelte";
  import ShareOnGoogle from "#lib/components/reviews/share-on-google.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { localizeHref } from "#lib/i18n/navigation.ts";
  import { m } from "#lib/paraglide/messages.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  let heading = $state<HTMLHeadingElement>();
  /** What they just wrote. Gone after a reload, when the plain Google link shows instead. */
  let written = $state("");
  /** The form is gone by now, so the new heading takes the focus and is read out. */
  async function onSent(comment: string) {
    written = comment;
    await tick();
    heading?.focus();
  }
</script>

<MaxWidthWrapper class="min-h-dvh max-w-2xl space-y-8 pt-28 pb-24 md:pt-36">
  <header class="space-y-3">
    <h1
      bind:this={heading}
      tabindex="-1"
      class="text-headline-sm text-balance outline-none md:text-display-sm"
    >
      {#if data.state === "open"}
        {m.products_reviews_form_title()}
      {:else if data.state === "used"}
        {m.products_reviews_form_thanksTitle()}
      {:else}
        {m.products_reviews_form_expiredTitle()}
      {/if}
    </h1>
    <p class="text-body-lg text-pretty text-muted-foreground">
      {#if data.state === "open"}
        {m.products_reviews_form_intro()}
      {:else if data.state === "used"}
        {m.products_reviews_form_thanksBody()}
      {:else}
        {m.products_reviews_form_expiredBody()}
      {/if}
    </p>
  </header>

  {#if data.state === "open"}
    <div class="space-y-4">
      {#if data.products.length > 1}
        <p>{m.products_reviews_form_wholeOrder()}</p>
      {/if}
      <ul class="space-y-3">
        {#each data.products as product (product.id)}
          <li class="flex items-center gap-4">
            <ImageWithFallback
              src={product.thumbnailUrl}
              alt=""
              width={64}
              height={64}
              class="size-16 shrink-0 rounded-2xl"
            />
            <p class="min-w-0 font-medium wrap-anywhere">
              <bdi>{product.title}</bdi>
            </p>
          </li>
        {/each}
      </ul>
    </div>
    <ReviewForm {onSent} />
  {:else}
    <!-- Google shows to everyone, whatever they rated: it allows no picking of happy customers -->
    {@const googleUrl = data.state === "used" ? data.googleReviewUrl : null}
    {#if googleUrl && written}
      <ShareOnGoogle text={written} url={googleUrl} />
    {/if}
    <div class="flex flex-wrap gap-3">
      {#if googleUrl && !written}
        <Button
          variant="outline"
          size="lg"
          href={googleUrl}
          target="_blank"
          rel="noopener"
        >
          {m.products_reviews_form_google()}
          <ArrowUpRightIcon data-icon="inline-end" class="rtl:-scale-x-100" />
        </Button>
      {/if}
      {#if data.state === "expired"}
        <Button variant="outline" size="lg" href={localizeHref("/contact")}>
          {m.products_reviews_form_contact()}
        </Button>
      {/if}
      <Button variant="outline" size="lg" href={localizeHref("/products")}>
        {m.products_reviews_form_shop()}
      </Button>
    </div>
  {/if}
</MaxWidthWrapper>
