<script lang="ts">
  import { Drawer as DrawerPrimitive } from "@ui-sdk/svelte/drawer";
  import type { ComponentProps } from "svelte";
  import { getDrawer, setDrawer, type SwipeDirection } from "./context.ts";

  // a drawer opened inside another comes from the same edge and stacks over it
  const parent = getDrawer();

  let {
    open = $bindable(),
    swipeDirection = parent?.swipeDirection ?? "down",
    onOpenChange,
    physics,
    ...restProps
  }: Omit<ComponentProps<typeof DrawerPrimitive>, "side"> & {
    /** The edge it leaves through, as legacy named it. Left and right are LTR terms, so RTL mirrors them. */
    swipeDirection?: SwipeDirection;
  } = $props();

  let content = $state<HTMLElement>();
  setDrawer({
    get swipeDirection() {
      return swipeDirection;
    },
    get content() {
      return content;
    },
    set content(element) {
      content = element;
    },
  });

  // The library's spring is fitted to iOS sheets (0.34 s), which reads as slow for an admin panel opened all day.
  // 0.24 s settles in about 250 ms instead of 360 ms. Still critically damped, so it never overshoots.
  const RESPONSE = 0.24;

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

<!-- a nested drawer renders at the end of the sheet under it, not in place, so its form never sits inside another -->
<DrawerPrimitive
  bind:open
  container={parent?.content}
  side={sides[swipeDirection]}
  onOpenChange={handleOpenChange}
  physics={{ response: RESPONSE, ...physics }}
  {...restProps}
/>
