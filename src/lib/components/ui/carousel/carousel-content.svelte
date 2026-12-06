<script lang="ts">
  import EmblaCarousel from "embla-carousel";
  import { cn, type WithElementRef } from "#lib/utils/cn.js";
  import { getEmblaContext } from "./context";
  import type { HTMLAttributes } from "svelte/elements";

  let {
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: WithElementRef<HTMLAttributes<HTMLDivElement>> = $props();

  const emblaCtx = getEmblaContext("<Carousel.Content/>");

  function embla(node: HTMLElement) {
    const api = EmblaCarousel(
      node,
      {
        container: "[data-embla-container]",
        slides: "[data-embla-slide]",
        direction: getComputedStyle(node).direction === "rtl" ? "rtl" : "ltr",
        ...emblaCtx.options,
        axis: emblaCtx.orientation === "horizontal" ? "x" : "y",
      },
      emblaCtx.plugins,
    );
    emblaCtx.onInit(api);
    return () => api.destroy();
  }
</script>

<div data-slot="carousel-content" class="overflow-hidden" {@attach embla}>
  <div
    bind:this={ref}
    class={cn(
      "flex",
      emblaCtx.orientation === "horizontal" ? "-ms-4" : "-mt-4 flex-col",
      className,
    )}
    data-embla-container=""
    {...restProps}
  >
    {@render children?.()}
  </div>
</div>
