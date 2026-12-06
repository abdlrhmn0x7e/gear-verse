<script lang="ts">
  import { cn, type WithElementRef } from "#lib/utils/cn.js";
  import {
    type CarouselAPI,
    type CarouselProps,
    type EmblaContext,
    setEmblaContext,
  } from "./context";

  let {
    ref = $bindable(null),
    opts = {},
    plugins = [],
    setApi = () => {},
    orientation = "horizontal",
    class: className,
    children,
    ...restProps
  }: WithElementRef<CarouselProps> = $props();

  // svelte-ignore state_referenced_locally
  const carousel = $state<EmblaContext>({
    api: undefined,
    scrollPrev: () => carousel.api?.scrollPrev(),
    scrollNext: () => carousel.api?.scrollNext(),
    scrollTo: (index, jump) => carousel.api?.scrollTo(index, jump),
    orientation,
    canScrollNext: false,
    canScrollPrev: false,
    options: opts,
    plugins,
    onInit,
    scrollSnaps: [],
    selectedIndex: 0,
  });
  setEmblaContext(carousel);

  function onSelect(api: CarouselAPI) {
    carousel.scrollSnaps = api.scrollSnapList();
    carousel.selectedIndex = api.selectedScrollSnap();
    carousel.canScrollNext = api.canScrollNext();
    carousel.canScrollPrev = api.canScrollPrev();
  }

  function onInit(api: CarouselAPI) {
    carousel.api = api;
    setApi(api);
    api.on("select", onSelect).on("reInit", onSelect);
    onSelect(api);
  }

  // arrow keys follow the reading direction, so in RTL the right arrow goes back
  function onkeydowncapture(event: KeyboardEvent) {
    const rtl =
      getComputedStyle(event.currentTarget as Element).direction === "rtl";
    if (event.key === (rtl ? "ArrowRight" : "ArrowLeft")) {
      event.preventDefault();
      carousel.scrollPrev();
    } else if (event.key === (rtl ? "ArrowLeft" : "ArrowRight")) {
      event.preventDefault();
      carousel.scrollNext();
    }
  }
</script>

<div
  bind:this={ref}
  data-slot="carousel"
  class={cn("relative", className)}
  role="region"
  aria-roledescription="carousel"
  {onkeydowncapture}
  {...restProps}
>
  {@render children?.()}
</div>
