<script lang="ts">
  import { m } from "#lib/paraglide/messages.js";
  import { getLocale } from "#lib/paraglide/runtime.js";
  import { cn } from "#lib/utils/cn.ts";
  import { PAY_ON_DELIVERY_METHODS } from "./pay-on-delivery.ts";

  /** A label and note with the accepted methods as logo tiles; stacks when its container is narrow. */
  let {
    label = m.products_payment_label(),
    note = m.products_payment_note(),
    class: className,
  }: {
    label?: string;
    /** pass null where the surrounding copy already explains shipping; shipping is confirmed per order, so the default never quotes a fee */
    note?: string | null;
    class?: string;
  } = $props();

  const locale = getLocale();
</script>

<div class={cn("@container", className)}>
  <div
    class="flex flex-col gap-3 @2xl:flex-row @2xl:items-center @2xl:justify-between @2xl:gap-8"
  >
    <div class="space-y-1">
      <p class="text-sm font-medium">{label}</p>
      {#if note}
        <p class="max-w-sm text-sm text-pretty text-muted-foreground">
          {note}
        </p>
      {/if}
    </div>
    <ul aria-label={label} class="flex flex-wrap gap-2">
      {#each PAY_ON_DELIVERY_METHODS as method (method.name)}
        <li
          class="inline-flex h-11 items-center gap-1.5 rounded-xl bg-logo-tile px-3.5 text-sm font-semibold tracking-tight whitespace-nowrap text-logo-tile-foreground"
        >
          {#if method.icon}
            <method.icon class="size-5" stroke-width="1.75" />
          {/if}
          {#if method.logo}
            <!-- full colour; add `grayscale` here for monochrome tiles -->
            <img
              src={method.logo.src}
              alt={method.logo.alt}
              width={method.logo.width}
              height={method.logo.height}
              loading="lazy"
              decoding="async"
              class="h-5 w-auto"
            />
          {/if}
          <!-- English keeps each wallet's own casing ("e& cash"); Arabic writes every one of them كاش, as the wallets do -->
          {#if method.label}
            {method.logo && locale === "en"
              ? method.label
              : m.products_payment_cash()}
          {/if}
        </li>
      {/each}
    </ul>
  </div>
</div>
