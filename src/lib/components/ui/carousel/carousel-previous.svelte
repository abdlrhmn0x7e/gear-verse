<script lang="ts">
  import ArrowLeft01Icon from "~icons/hugeicons/arrow-left-01";
  import { Button, type Props } from "#lib/components/ui/button/index.js";
  import { cn } from "#lib/utils/cn.js";
  import { getEmblaContext } from "./context";
  import type { WithoutChildren } from "bits-ui";

  let {
    ref = $bindable(null),
    class: className,
    variant = "outline",
    size = "icon-sm",
    ...restProps
  }: WithoutChildren<Props> = $props();

  const emblaCtx = getEmblaContext("<Carousel.Previous/>");
</script>

<Button
  data-slot="carousel-previous"
  {variant}
  {size}
  disabled={!emblaCtx.canScrollPrev}
  class={cn(
    "absolute touch-manipulation rounded-full",
    emblaCtx.orientation === "horizontal"
      ? "inset-y-0 -start-12 my-auto"
      : "start-1/2 -top-12 -translate-x-1/2 rotate-90 rtl:translate-x-1/2",
    className,
  )}
  onclick={emblaCtx.scrollPrev}
  {...restProps}
  bind:ref
>
  <ArrowLeft01Icon
    stroke-width="2"
    class={cn(emblaCtx.orientation === "horizontal" && "rtl:-scale-x-100")}
  />
  <span class="sr-only">Previous slide</span>
</Button>
