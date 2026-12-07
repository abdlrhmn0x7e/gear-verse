<script lang="ts">
  import { Select as SelectPrimitive } from "bits-ui";
  import UnfoldMoreIcon from "~icons/hugeicons/unfold-more";
  import { fieldTriggerClassName } from "./field-trigger";
  import { cn, type WithoutChild } from "#lib/utils/cn.ts";

  let {
    ref = $bindable(null),
    class: className,
    children,
    size = "default",
    ...restProps
  }: WithoutChild<SelectPrimitive.TriggerProps> & {
    size?: "sm" | "default";
  } = $props();
</script>

<SelectPrimitive.Trigger
  bind:ref
  data-slot="select-trigger"
  data-size={size}
  class={cn(
    fieldTriggerClassName,
    "*:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-1.5",
    className,
  )}
  {...restProps}
>
  {@render children?.()}
  <UnfoldMoreIcon
    stroke-width="2"
    class="pointer-events-none size-4 text-muted-foreground"
  />
</SelectPrimitive.Trigger>
