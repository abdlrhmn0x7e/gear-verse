<script lang="ts">
  import { ParaglideMessage } from "@inlang/paraglide-js-svelte";
  import { invalidateAll } from "$app/navigation";
  import { onMount } from "svelte";
  import ArrowRightIcon from "~icons/lucide/arrow-right";
  import CheckIcon from "~icons/lucide/check";
  import MaxWidthWrapper from "#lib/components/max-width-wrapper.svelte";
  import OrderDetails from "#lib/components/orders/order-details.svelte";
  import SaveOrdersPrompt from "#lib/components/orders/save-orders-prompt.svelte";
  import { mountGoogleSurvey } from "#lib/components/reviews/google-survey.ts";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { localizeHref } from "#lib/i18n/navigation.ts";
  import { m } from "#lib/paraglide/messages.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  onMount(() => {
    if (data.survey) return mountGoogleSurvey(data.survey);
  });
</script>

<section>
  <MaxWidthWrapper class="min-h-dvh max-w-2xl pt-28 pb-24 md:pt-36">
    <header class="flex flex-col items-center gap-5 text-center">
      <span
        class="flex size-14 items-center justify-center rounded-full bg-brand-subtle text-brand-text"
      >
        <CheckIcon class="size-7" stroke-width="2.5" />
      </span>
      <div class="space-y-2">
        <h1 class="text-headline-sm text-balance md:text-display-sm">
          {m.checkout_success_title()}
        </h1>
        <p class="mx-auto max-w-md text-pretty text-muted-foreground">
          <!-- a string, so the number isn't grouped like a price -->
          <ParaglideMessage
            message={m.checkout_success_description}
            inputs={{ id: String(data.order.id) }}
          >
            {#snippet number({ children })}
              <span class="font-medium text-foreground tabular-nums">
                {@render children?.()}
              </span>
            {/snippet}
          </ParaglideMessage>
        </p>
      </div>
    </header>

    <OrderDetails
      order={data.order}
      onRefresh={invalidateAll}
      whatsappNumber={data.whatsappNumber}
      headingLevel={2}
      class="mt-10"
    />

    <div class="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
      <Button size="xl" href={localizeHref(`/orders?orderId=${data.order.id}`)}>
        {m.checkout_success_track()}
        <ArrowRightIcon data-icon="inline-end" class="rtl:-scale-x-100" />
      </Button>
      <Button size="xl" variant="ghost" href={localizeHref("/products")}>
        {m.checkout_success_continue()}
        <ArrowRightIcon data-icon="inline-end" class="rtl:-scale-x-100" />
      </Button>
    </div>

    {#if data.isAnonymous}
      <SaveOrdersPrompt
        callbackURL={`/checkout/success?orderId=${data.order.id}`}
        class="mt-10"
      />
    {/if}
  </MaxWidthWrapper>
</section>
