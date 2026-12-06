<script lang="ts">
  import { cn, type WithElementRef } from "#lib/utils/cn.js";
  import type { HTMLAttributes } from "svelte/elements";

  let {
    ref = $bindable(null),
    class: className,
    orientation = "horizontal",
    decorative = false,
    "data-slot": dataSlot = "separator",
    ...restProps
  }: WithElementRef<HTMLAttributes<HTMLDivElement>> & {
    orientation?: "horizontal" | "vertical";
    /** Purely visual: hidden from assistive technology */
    decorative?: boolean;
  } = $props();
</script>

<div
  bind:this={ref}
  data-slot={dataSlot}
  data-orientation={orientation}
  role={decorative ? "none" : "separator"}
  aria-orientation={decorative || orientation === "horizontal"
    ? undefined
    : orientation}
  class={cn(
    "shrink-0 bg-border data-horizontal:h-px data-horizontal:w-full data-vertical:w-px data-vertical:self-stretch",
    className,
  )}
  {...restProps}
></div>
