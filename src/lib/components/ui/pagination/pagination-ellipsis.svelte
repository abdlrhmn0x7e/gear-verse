<script lang="ts">
  import MoreHorizontalCircle01Icon from "~icons/hugeicons/more-horizontal-circle-01";
  import { cn, type WithElementRef } from "#lib/utils/cn.ts";
  import type { HTMLAttributes } from "svelte/elements";

  let {
    ref = $bindable(null),
    class: className,
    ...restProps
  }: WithElementRef<HTMLAttributes<HTMLSpanElement>> = $props();
</script>

<span
  bind:this={ref}
  aria-hidden="true"
  data-slot="pagination-ellipsis"
  class={cn(
    "flex size-9 items-center justify-center [&_svg:not([class*='size-'])]:size-4",
    className,
  )}
  {...restProps}
>
  <MoreHorizontalCircle01Icon stroke-width="2" />
  <span class="sr-only">More pages</span>
</span>
