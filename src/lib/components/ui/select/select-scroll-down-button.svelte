<script lang="ts">
  import { Select as SelectPrimitive } from "bits-ui";
  import ArrowDown01Icon from "~icons/hugeicons/arrow-down-01";
  import { cn, type WithoutChildrenOrChild } from "#lib/utils/cn.js";

  let {
    ref = $bindable(null),
    class: className,
    ...restProps
  }: WithoutChildrenOrChild<SelectPrimitive.ScrollDownButtonProps> = $props();
</script>

<SelectPrimitive.ScrollDownButton
  bind:ref
  data-slot="select-scroll-down-button"
  class={cn(
    "bottom-0 z-10 flex w-full cursor-default items-center justify-center bg-popover py-1 [&_svg:not([class*='size-'])]:size-4",
    className,
  )}
  {...restProps}
>
  <ArrowDown01Icon stroke-width="2" />
</SelectPrimitive.ScrollDownButton>
