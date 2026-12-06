<script lang="ts">
  import ArrowRight01Icon from "~icons/hugeicons/arrow-right-01";
  import { cn, type WithElementRef } from "#lib/utils/cn.js";
  import type { HTMLLiAttributes } from "svelte/elements";

  let {
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: WithElementRef<HTMLLiAttributes> = $props();
</script>

<li
  bind:this={ref}
  data-slot="breadcrumb-separator"
  role="presentation"
  aria-hidden="true"
  class={cn("[&>svg]:size-3.5", className)}
  {...restProps}
>
  {#if children}
    {@render children?.()}
  {:else}
    <ArrowRight01Icon stroke-width="2" class="rtl:-scale-x-100" />
  {/if}
</li>
