<script lang="ts">
  import { ParaglideMessage } from "@inlang/paraglide-js-svelte";
  import MaxWidthWrapper from "#lib/components/max-width-wrapper.svelte";
  import OrderCards from "#lib/components/orders/order-cards.svelte";
  import OrdersDrawer from "#lib/components/orders/orders-drawer.svelte";
  import WhatsAppNumberLink from "#lib/components/whatsapp-number-link.svelte";
  import { m } from "#lib/paraglide/messages.js";

  let { data } = $props();
</script>

<section class="min-h-dvh pt-28 pb-24 md:pt-36">
  <MaxWidthWrapper class="max-w-3xl space-y-8">
    <header class="space-y-2">
      <h1 class="text-headline-sm text-balance md:text-display-sm">
        {m.orders_title()}
      </h1>
      <p class="text-pretty text-muted-foreground">
        {m.orders_description()}
        {#if data.whatsappNumber}
          {@const whatsappNumber = data.whatsappNumber}
          <ParaglideMessage message={m.orders_questions}>
            {#snippet number()}
              <WhatsAppNumberLink
                number={whatsappNumber}
                message={m.common_whatsapp_orderQuestion()}
                class="font-medium text-foreground tabular-nums underline decoration-from-font underline-offset-4"
              />
            {/snippet}
          </ParaglideMessage>
        {/if}
      </p>
    </header>

    <OrderCards isGuest={data.isGuest} firstPage={data.firstPage} />
    <OrdersDrawer whatsappNumber={data.whatsappNumber} />
  </MaxWidthWrapper>
</section>
