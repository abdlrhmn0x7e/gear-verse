<script lang="ts">
  import ChevronLeftIcon from "~icons/lucide/chevron-left";
  import ChevronRightIcon from "~icons/lucide/chevron-right";
  import ImageWithFallback from "#lib/components/image-with-fallback.svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { m } from "#lib/paraglide/messages.js";
  import { getProductSelection } from "#lib/products/selection.svelte.ts";
  import { cn } from "#lib/utils/cn.ts";

  let {
    media,
    variantPhotos,
    title,
  }: {
    media: string[];
    /** each variant's photo; empty when a single variant is the product itself */
    variantPhotos: string[];
    title: string;
  } = $props();

  const selection = getProductSelection();

  // the opening variant's photo leads, so the server renders the gallery on it and nothing scrolls on load; then
  // every other variant's photo and the product's own. Shared photos show once.
  const openingPhoto = selection.variant?.thumbnailUrl ?? "";
  const photos = $derived([
    ...new Set([openingPhoto, ...variantPhotos, ...media].filter(Boolean)),
  ]);
  const variantIndex = $derived(
    selection.variant?.thumbnailUrl
      ? photos.indexOf(selection.variant.thumbnailUrl)
      : -1,
  );

  // picking a variant moves the gallery to its photo; a swipe or a thumbnail then holds until the next pick
  let activeIndex = $state(0);
  let scroller = $state<HTMLUListElement>();
  let strip = $state<HTMLUListElement>();
  let mounted = false;

  function scrollToPhoto(index: number) {
    if (!scroller) return;
    // the first move, on load, jumps; a pick glides unless motion is reduced
    const behavior =
      !mounted || window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth";
    const inline = getComputedStyle(scroller).direction === "rtl" ? -1 : 1;
    scroller.scrollTo({
      left: inline * index * scroller.clientWidth,
      behavior,
    });

    // centres the thumbnail by scrolling the strip alone; scrollIntoView would scroll the page too
    const thumb = strip?.children[index];
    if (!strip || !thumb) return;
    const stripBox = strip.getBoundingClientRect();
    const thumbBox = thumb.getBoundingClientRect();
    strip.scrollBy({
      left:
        thumbBox.left +
        thumbBox.width / 2 -
        (stripBox.left + stripBox.width / 2),
      behavior,
    });
  }

  $effect(() => {
    if (variantIndex >= 0) {
      activeIndex = variantIndex;
      scrollToPhoto(variantIndex);
    }
    mounted = true;
  });

  // the photos swipe; the thumbnails follow whichever one the scroller settles on
  function handleScroll(event: UIEvent & { currentTarget: HTMLUListElement }) {
    const { scrollLeft, clientWidth } = event.currentTarget;
    if (!clientWidth) return;
    // RTL scrolls from 0 into negative scrollLeft
    const index = Math.round(Math.abs(scrollLeft) / clientWidth);
    if (index >= 0 && index < photos.length) activeIndex = index;
  }

  function showPhoto(index: number) {
    activeIndex = index;
    scrollToPhoto(index);
  }

  // a mouse wheel only turns vertically, so over the strip it moves the thumbnails until they run out, then the page
  function handleStripWheel(
    event: WheelEvent & { currentTarget: HTMLUListElement },
  ) {
    const list = event.currentTarget;
    if (event.ctrlKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY))
      return;
    const max = list.scrollWidth - list.clientWidth;
    // RTL scrolls from 0 into negative scrollLeft
    const offset = Math.abs(list.scrollLeft);
    if (max <= 0 || (event.deltaY < 0 ? offset <= 0 : offset >= max - 1))
      return;
    event.preventDefault();
    // or the page's smooth scrolling moves the page as well
    event.stopPropagation();
    const inline = getComputedStyle(list).direction === "rtl" ? -1 : 1;
    // Firefox reports a mouse wheel in lines
    const pixels = event.deltaMode === 1 ? event.deltaY * 40 : event.deltaY;
    list.scrollBy({ left: inline * pixels });
  }
</script>

<!-- min-w-0, or the thumbnail strip's full width sets the width of the page's one-column grid on phones -->
<div class="flex min-w-0 flex-col gap-4">
  <div class="relative">
    <ul
      bind:this={scroller}
      onscroll={handleScroll}
      aria-label={photos.length > 1
        ? m.products_gallery_photos({ title })
        : undefined}
      class="no-scrollbar flex aspect-square snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain rounded-[2rem]"
    >
      {#each photos as photo, index (`${photo}-${index}`)}
        <li
          class="relative image-well size-full shrink-0 snap-center snap-always"
        >
          <ImageWithFallback
            src={photo}
            alt={photos.length > 1
              ? m.products_gallery_photoAlt({
                  title,
                  index: index + 1,
                  total: photos.length,
                })
              : title}
            width={1200}
            height={1200}
            sizes="(min-width: 1024px) 55vw, 100vw"
            priority={index === 0}
            class="size-full rounded-none border-none bg-transparent"
          />
        </li>
      {/each}
    </ul>
    {#if photos.length > 1}
      <!-- wrappers place the arrows: the button's own surface sets `position: relative` -->
      <div class="absolute start-3 top-1/2 -translate-y-1/2">
        <Button
          variant="outline"
          size="icon-lg"
          class="rounded-full"
          aria-label={m.products_gallery_previous()}
          disabled={activeIndex === 0}
          onclick={() => showPhoto(activeIndex - 1)}
        >
          <ChevronLeftIcon class="rtl:-scale-x-100" />
        </Button>
      </div>
      <div class="absolute end-3 top-1/2 -translate-y-1/2">
        <Button
          variant="outline"
          size="icon-lg"
          class="rounded-full"
          aria-label={m.products_gallery_next()}
          disabled={activeIndex === photos.length - 1}
          onclick={() => showPhoto(activeIndex + 1)}
        >
          <ChevronRightIcon class="rtl:-scale-x-100" />
        </Button>
      </div>
    {/if}
  </div>

  {#if photos.length > 1}
    <ul
      bind:this={strip}
      onwheel={handleStripWheel}
      aria-label={m.products_gallery_thumbnails()}
      class="-mx-1.5 no-scrollbar flex gap-3 overflow-x-auto p-1.5"
    >
      {#each photos as photo, index (`${photo}-${index}`)}
        <li class="shrink-0">
          <button
            type="button"
            aria-label={m.products_gallery_showPhoto({
              index: index + 1,
              total: photos.length,
            })}
            aria-current={index === activeIndex}
            onclick={() => showPhoto(index)}
            class={cn(
              "image-well block size-20 overflow-hidden rounded-2xl outline-offset-2 transition-[outline-color] duration-150 md:size-24",
              index === activeIndex
                ? "outline-2 outline-foreground"
                : "outline-2 outline-transparent hover:outline-border",
              "focus-visible:outline-focus",
            )}
          >
            <ImageWithFallback
              src={photo}
              alt=""
              width={192}
              height={192}
              class="size-full rounded-none border-none bg-transparent"
            />
          </button>
        </li>
      {/each}
    </ul>
  {/if}
</div>
