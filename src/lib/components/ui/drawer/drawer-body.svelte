<script lang="ts">
  import { cn, type WithElementRef } from "#lib/utils/cn.ts";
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
  data-slot="drawer-body"
  class={cn(
    "min-h-0 flex-1 scroll-fade overflow-y-auto overscroll-contain px-4 pb-4",
    className,
  )}
  {...restProps}
>
  {@render children?.()}
</div>
