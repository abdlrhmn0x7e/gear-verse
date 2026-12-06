<script lang="ts">
  import { Tooltip as TooltipPrimitive } from "bits-ui";
  import { cn, type WithoutChildrenOrChild } from "#lib/utils/cn.ts";
  import TooltipPortal from "./tooltip-portal.svelte";
  import type { ComponentProps } from "svelte";

  // The bubble sits sideOffset + the arrow's 6px from the trigger: 10px, as the legacy ARROW_CLEARANCE gave
  let {
    ref = $bindable(null),
    class: className,
    sideOffset = 4,
    side = "top",
    children,
    portalProps,
    ...restProps
  }: TooltipPrimitive.ContentProps & {
    portalProps?: WithoutChildrenOrChild<ComponentProps<typeof TooltipPortal>>;
  } = $props();
</script>

<TooltipPortal {...portalProps}>
  <TooltipPrimitive.Content
    bind:ref
    data-slot="tooltip-content"
    {sideOffset}
    {side}
    class={cn(
      "relative isolate z-50 flex w-fit max-w-xs origin-(--bits-tooltip-content-transform-origin) items-center gap-1.5 rounded-xl bg-foreground px-3 py-1.5 text-xs text-background has-data-[slot=kbd]:pe-1.5 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 **:data-[slot=kbd]:relative **:data-[slot=kbd]:isolate **:data-[slot=kbd]:z-50 **:data-[slot=kbd]:rounded-lg data-[state=delayed-open]:animate-in data-[state=delayed-open]:fade-in-0 data-[state=delayed-open]:zoom-in-95 data-[state=instant-open]:animate-in data-[state=instant-open]:fade-in-0 data-[state=instant-open]:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
      className,
    )}
    {...restProps}
  >
    {@render children?.()}
    <!-- The wrapper points away from the bubble on every side, so one rotated square serves them all. Its centre is
         sunk 3.75px into the bubble, so its sides meet a pill's round end along the curve instead of poking out past
         it as a notch, and it sits under the content (the bubble isolates) so the sunk half never covers the label. -->
    <TooltipPrimitive.Arrow width={12} height={6}>
      {#snippet child({ props })}
        <div {...props} class="-z-10">
          <div
            data-slot="tooltip-arrow"
            class="absolute top-[-3.75px] left-1/2 size-3 -translate-1/2 rotate-45 rounded-[2px] bg-foreground"
          ></div>
        </div>
      {/snippet}
    </TooltipPrimitive.Arrow>
  </TooltipPrimitive.Content>
</TooltipPortal>
