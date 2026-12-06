<script lang="ts">
  import {
    buttonVariants,
    type ButtonSize,
  } from "#lib/components/ui/button/index.ts";
  import { cn, type WithElementRef } from "#lib/utils/cn.ts";
  import type { HTMLAnchorAttributes } from "svelte/elements";

  // A real link, so every page is crawlable and the list works before hydration
  let {
    ref = $bindable(null),
    class: className,
    isActive = false,
    size = "icon",
    children,
    ...restProps
  }: WithElementRef<HTMLAnchorAttributes> & {
    isActive?: boolean;
    size?: ButtonSize;
  } = $props();

  const variant = $derived(isActive ? "outline" : "ghost");
</script>

<a
  bind:this={ref}
  aria-current={isActive ? "page" : undefined}
  data-slot="pagination-link"
  data-active={isActive}
  data-variant={variant}
  data-size={size}
  class={cn(buttonVariants({ variant, size }), className)}
  {...restProps}
>
  {@render children?.()}
</a>
