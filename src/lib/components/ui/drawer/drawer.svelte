<script lang="ts">
  import { Drawer as DrawerPrimitive } from "@ui-sdk/svelte/drawer";
  import type { ComponentProps } from "svelte";

  type SwipeDirection = "down" | "up" | "left" | "right";

  let {
    open = $bindable(),
    swipeDirection = "down",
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
</script>

<DrawerPrimitive bind:open side={sides[swipeDirection]} {...restProps} />
