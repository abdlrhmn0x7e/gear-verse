<script lang="ts">
  import ChevronLeftIcon from "~icons/lucide/chevron-left";
  import ChevronRightIcon from "~icons/lucide/chevron-right";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { cn } from "#lib/utils/cn.ts";
  import type { Snippet } from "svelte";

  /**
   * A native scroll-snap row that keeps three cards in view on tablets and four from laptops up (in one or two rows),
   * with previous and next buttons; phones swipe it like the plain product row. The browser's own scrolling carries
   * the physics, so touch and trackpads feel native. Wrap each card in ProductCarouselItem.
   */
  let {
    label,
    rows = 1,
    class: className,
    children,
  }: {
    label: string;
    rows?: 1 | 2;
    class?: string;
    children: Snippet;
  } = $props();

  let list = $state<HTMLUListElement>();
  let atStart = $state(true);
  let atEnd = $state(false);

  function update() {
    if (!list) return;
    // RTL scrolls from 0 into negative scrollLeft
    const offset = Math.abs(list.scrollLeft);
    atStart = offset <= 1;
    atEnd = offset + list.clientWidth >= list.scrollWidth - 1;
  }

  $effect(() => {
    if (!list) return;
    update();
    const observer = new ResizeObserver(update);
    observer.observe(list);
    return () => observer.disconnect();
  });

  function scrollByCard(direction: 1 | -1) {
    const card = list?.firstElementChild;
    if (!list || !card) return;

    const style = getComputedStyle(list);
    const gap = Number.parseFloat(style.columnGap) || 0;
    const inline = style.direction === "rtl" ? -1 : 1;
    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.scrollBy({
      left: inline * direction * (card.getBoundingClientRect().width + gap),
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }
</script>

<div
  role="region"
  aria-roledescription="carousel"
  aria-label={label}
  class={cn("space-y-4", className)}
>
  <ul
    bind:this={list}
    onscroll={update}
    class={cn(
      "-mx-6 -my-2 no-scrollbar grid snap-x snap-mandatory scroll-px-6 auto-cols-[80vw] grid-flow-col gap-4 overflow-x-auto overscroll-x-contain px-6 py-2 [contain:paint] md:mx-0 md:scroll-px-0 md:auto-cols-[calc((100%-3rem)/3)] md:gap-6 md:px-0 lg:auto-cols-[calc((100%-4.5rem)/4)]",
      rows === 2 && "auto-cols-[42vw] grid-rows-2",
    )}
  >
    {@render children()}
  </ul>

  <div class="hidden justify-end gap-2 md:flex">
    <Button
      variant="outline"
      size="icon-lg"
      class="rounded-full"
      aria-label={m.products_carousel_previous()}
      disabled={atStart}
      onclick={() => scrollByCard(-1)}
    >
      <ChevronLeftIcon class="rtl:-scale-x-100" />
    </Button>
    <Button
      variant="outline"
      size="icon-lg"
      class="rounded-full"
      aria-label={m.products_carousel_next()}
      disabled={atEnd}
      onclick={() => scrollByCard(1)}
    >
      <ChevronRightIcon class="rtl:-scale-x-100" />
    </Button>
  </div>
</div>
