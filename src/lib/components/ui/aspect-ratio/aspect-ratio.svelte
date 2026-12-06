<script lang="ts">
  import { cn, type WithElementRef } from "#lib/utils/cn.js";
  import type { HTMLAttributes } from "svelte/elements";

  let {
    ref = $bindable(null),
    ratio,
    class: className,
    style,
    children,
    ...restProps
  }: WithElementRef<HTMLAttributes<HTMLDivElement>> & {
    ratio: number;
  } = $props();
</script>

<div
  bind:this={ref}
  data-slot="aspect-ratio"
  style="--ratio: {ratio}; {style ?? ''}"
  class={cn("relative aspect-(--ratio)", className)}
  {...restProps}
>
  {@render children?.()}
</div>
