<script lang="ts">
  import { m } from "#lib/paraglide/messages.js";
  import { cn } from "#lib/utils/cn.ts";
  import TrustPromiseItem from "./trust-promise-item.svelte";
  import { TRUST_PROMISES } from "./trust-promises.ts";

  /** The three promises in one grey panel, on the home and product pages. From lg they share a row:
   * justify-between makes both inner gaps equal and leaves the panel's own padding as the gap at each end. */
  let { class: className }: { class?: string } = $props();
</script>

<ul
  aria-label={m.common_trust_label()}
  class={cn(
    "flex flex-col gap-6 rounded-3xl bg-card p-6 md:p-8 lg:flex-row lg:items-center lg:justify-between lg:gap-8 lg:p-10 xl:px-24",
    className,
  )}
>
  {#each TRUST_PROMISES as promise (promise.id)}
    <TrustPromiseItem {promise} />
  {/each}
</ul>
