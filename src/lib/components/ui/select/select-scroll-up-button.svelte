<script lang="ts">
  import { Select as SelectPrimitive } from "bits-ui";
  import ArrowUp01Icon from "~icons/hugeicons/arrow-up-01";
  import { cn, type WithoutChildrenOrChild } from "#lib/utils/cn.ts";

  let {
    ref = $bindable(null),
    class: className,
    ...restProps
  }: WithoutChildrenOrChild<SelectPrimitive.ScrollUpButtonProps> = $props();
</script>

<SelectPrimitive.ScrollUpButton
  bind:ref
  data-slot="select-scroll-up-button"
  class={cn(
    "top-0 z-10 flex w-full cursor-default items-center justify-center bg-popover py-1 [&_svg:not([class*='size-'])]:size-4",
    className,
  )}
  {...restProps}
>
  <ArrowUp01Icon stroke-width="2" />
</SelectPrimitive.ScrollUpButton>
