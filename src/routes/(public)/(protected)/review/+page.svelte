<script lang="ts">
  import GoogleSignInButton from "#lib/components/auth/google-sign-in-button.svelte";
  import MaxWidthWrapper from "#lib/components/max-width-wrapper.svelte";
  import ReviewProducts from "#lib/components/orders/review-products.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { localizeHref } from "#lib/i18n/navigation.ts";
  import { m } from "#lib/paraglide/messages.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<MaxWidthWrapper class="min-h-dvh max-w-2xl space-y-6 pt-28 pb-24 md:pt-36">
  <h1 class="text-headline-sm text-balance md:text-display-sm">
    {m.orders_reviewLatest()}
  </h1>
  {#if data.products.length}
    <p class="text-pretty text-muted-foreground">{m.orders_reviewIntro()}</p>
    <ReviewProducts products={data.products} />
  {:else if data.guest}
    <p class="text-pretty text-muted-foreground">{m.orders_reviewSignIn()}</p>
    <GoogleSignInButton size="lg" callbackURL="/review" />
  {:else}
    <p class="text-pretty text-muted-foreground">{m.orders_reviewEmpty()}</p>
  {/if}
  {#if !data.guest || data.products.length}
    <Button variant="outline" href={localizeHref("/orders")}>
      {m.orders_title()}
    </Button>
  {/if}
</MaxWidthWrapper>
