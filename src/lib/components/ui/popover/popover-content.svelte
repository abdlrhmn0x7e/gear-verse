<script lang="ts">
  import { Popover as PopoverPrimitive } from "bits-ui";
  import { cn, type WithoutChildrenOrChild } from "#lib/utils/cn.js";
  import PopoverPortal from "./popover-portal.svelte";
  import type { ComponentProps } from "svelte";

  let {
    ref = $bindable(null),
    class: className,
    sideOffset = 4,
    align = "center",
    portalProps,
    ...restProps
  }: PopoverPrimitive.ContentProps & {
    portalProps?: WithoutChildrenOrChild<ComponentProps<typeof PopoverPortal>>;
  } = $props();
</script>

<!-- A popover holding a command menu is a combobox dropdown, so it takes the trigger's width and the menu's shape -->
<PopoverPortal {...portalProps}>
  <PopoverPrimitive.Content
    bind:ref
    data-slot="popover-content"
    {sideOffset}
    {align}
    class={cn(
      "surface-control z-50 flex w-72 origin-(--bits-popover-content-transform-origin) flex-col gap-4 rounded-[24px] p-4 text-sm text-popover-foreground outline-hidden duration-100 surface-floating [--surface-shadow:var(--shadow-lg)] has-data-[slot=command]:w-(--bits-popover-anchor-width) has-data-[slot=command]:min-w-48 has-data-[slot=command]:gap-0 has-data-[slot=command]:overflow-hidden has-data-[slot=command]:rounded-[20px] has-data-[slot=command]:p-0 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
      className,
    )}
    {...restProps}
  />
</PopoverPortal>
