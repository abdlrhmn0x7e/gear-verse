<script lang="ts">
  import { Drawer as DrawerPrimitive } from "@ui-sdk/svelte/drawer";
  import type { ComponentProps } from "svelte";

  type SwipeDirection = "down" | "up" | "left" | "right";

  let {
    open = $bindable(),
    swipeDirection = "down",
    onOpenChange,
    ...restProps
  }: Omit<ComponentProps<typeof DrawerPrimitive>, "side"> & {
    /** The edge it leaves through, as legacy named it. Left and right are LTR terms, so RTL mirrors them. */
    swipeDirection?: SwipeDirection;
  } = $props();

  const sides = {
    down: "bottom",
    up: "top",
    left: "start",
    right: "end",
  } as const;

  const handleOpenChange: typeof onOpenChange = (next, details) => {
    // the drawer hears Escape before a Bits popover, select or dialog open inside it, so leave Escape to that layer
    const bitsLayers = (
      globalThis as { bitsEscapeLayers?: Map<unknown, unknown> }
    ).bitsEscapeLayers;
    if (!next && details.reason === "escape-key" && bitsLayers?.size) {
      details.cancel();
      return;
    }
    onOpenChange?.(next, details);
  };
</script>

<DrawerPrimitive
  bind:open
  side={sides[swipeDirection]}
  onOpenChange={handleOpenChange}
  {...restProps}
/>
