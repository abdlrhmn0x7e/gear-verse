<script lang="ts">
  import MinusSignIcon from "~icons/hugeicons/minus-sign";
  import type { WithElementRef } from "#lib/utils/cn.ts";
  import { cn } from "#lib/utils/cn.ts";
  import type { HTMLAttributes } from "svelte/elements";

  let {
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: WithElementRef<HTMLAttributes<HTMLDivElement>> = $props();
</script>

<div
  bind:this={ref}
  data-slot="input-otp-separator"
  role="separator"
  class={cn(
    "flex items-center [&_svg:not([class*='size-'])]:size-4",
    className,
  )}
  {...restProps}
>
  {#if children}
    {@render children?.()}
  {:else}
    <MinusSignIcon stroke-width="2" />
  {/if}
</div>
