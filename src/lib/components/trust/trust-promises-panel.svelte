<script lang="ts">
  import { m } from "#lib/paraglide/messages.js";
  import { cn } from "#lib/utils/cn.ts";
  import TrustPromiseItem from "./trust-promise-item.svelte";
  import {
    BACKORDER_DELIVERY_PROMISE,
    COMING_SOON_DELIVERY,
    TRUST_PROMISES,
  } from "./trust-promises.ts";

  /** The three promises in one grey panel, on the home and product pages. From lg they share a row:
   * justify-between makes both inner gaps equal and leaves the panel's own padding as the gap at each end. */
  let {
    backorder = false,
    comingSoon = false,
    class: className,
  }: {
    /** the product is sourced on backorder, so delivery shows the sourcing time */
    backorder?: boolean;
    comingSoon?: boolean;
    class?: string;
  } = $props();

  const delivery = $derived(
    comingSoon
      ? COMING_SOON_DELIVERY
      : backorder
        ? BACKORDER_DELIVERY_PROMISE
        : null,
  );
</script>

<ul
  aria-label={m.common_trust_label()}
  class={cn(
    "flex flex-col gap-6 rounded-3xl bg-card p-6 md:p-8 lg:flex-row lg:items-center lg:justify-between lg:gap-8 lg:p-10 xl:px-24",
    className,
  )}
>
  {#each TRUST_PROMISES as promise (promise.id)}
    <TrustPromiseItem
      promise={delivery && promise.id === "delivery" ? delivery : promise}
    />
  {/each}
</ul>
