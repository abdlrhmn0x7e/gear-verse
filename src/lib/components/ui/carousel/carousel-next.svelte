<script lang="ts">
  import ArrowRight01Icon from "~icons/hugeicons/arrow-right-01";
  import { Button, type Props } from "#lib/components/ui/button/index.ts";
  import { cn } from "#lib/utils/cn.ts";
  import { getEmblaContext } from "./context";
  import type { WithoutChildren } from "bits-ui";

  let {
    ref = $bindable(null),
    class: className,
    variant = "outline",
    size = "icon-sm",
    ...restProps
  }: WithoutChildren<Props> = $props();

  const emblaCtx = getEmblaContext("<Carousel.Next/>");
</script>

<Button
  data-slot="carousel-next"
  {variant}
  {size}
  disabled={!emblaCtx.canScrollNext}
  class={cn(
    "absolute touch-manipulation rounded-full",
    emblaCtx.orientation === "horizontal"
      ? "inset-y-0 -end-12 my-auto"
      : "start-1/2 -bottom-12 -translate-x-1/2 rotate-90 rtl:translate-x-1/2",
    className,
  )}
  onclick={emblaCtx.scrollNext}
  {...restProps}
  bind:ref
>
  <ArrowRight01Icon
    stroke-width="2"
    class={cn(emblaCtx.orientation === "horizontal" && "rtl:-scale-x-100")}
  />
  <span class="sr-only">Next slide</span>
</Button>
