<script lang="ts" module>
  /**
   * The one switch for image resizing. On, images load through Cloudflare's `/cdn-cgi/image/` on this zone, which
   * needs Image Transformations enabled and the S3 bucket allowed as a source. Off, every image loads its original URL.
   * Vite's dev server has no `/cdn-cgi/image/`, so it is on only in a production build.
   */
  // shortcut: off until Images > Transformations is enabled for the zone and the S3 bucket is an allowed source;
  // set to import.meta.env.PROD then
  export const IMAGE_TRANSFORMS = false;
</script>

<script lang="ts">
  import { Image } from "@unpic/svelte/base";
  import { generate } from "unpic/providers/cloudflare";
  import ImageOffIcon from "~icons/lucide/image-off";
  import { Skeleton } from "#lib/components/ui/skeleton/index.ts";
  import { cn } from "#lib/utils/cn.ts";
  import { m } from "#lib/paraglide/messages.js";
  import type { HTMLImgAttributes } from "svelte/elements";

  type Transformer = (
    src: string | URL,
    operations: { width?: number; height?: number },
  ) => string;

  let {
    src,
    alt,
    width = 640,
    height = 640,
    layout = "constrained",
    sizes,
    priority = false,
    unoptimized = !IMAGE_TRANSFORMS,
    class: className,
    ...restProps
  }: Omit<HTMLImgAttributes, "src" | "width" | "height" | "sizes"> & {
    src: string;
    alt: string;
    /** The size it shows at, which sets the srcset widths; a square 640 as the Next.js app used by default */
    width?: number;
    height?: number;
    /** constrained: up to `width`; fullWidth: the viewport's width; fixed: exactly `width` */
    layout?: "constrained" | "fullWidth" | "fixed";
    /** Overrides the sizes the layout derives from `width` */
    sizes?: string;
    /** Above the fold, often the LCP image: eager, high fetch priority, shown from the server HTML without a fade */
    priority?: boolean;
    /** Loads the original URL with no resizing */
    unoptimized?: boolean;
  } = $props();

  const cloudflare: Transformer = (source, { width, height }) =>
    generate(source, { width, height, quality: 85 }, {});
  const original: Transformer = (source) => source.toString();

  // keyed by src, so a new src starts hidden again without an effect racing the load event Svelte replays on hydration
  let loadedSrc = $state<string>();
  let failedSrc = $state<string>();
  const loaded = $derived(loadedSrc === src);
  const failed = $derived(failedSrc === src);
</script>

{#if failed}
  <div
    class="flex size-full flex-col items-center justify-center gap-3 rounded-lg bg-muted"
  >
    <ImageOffIcon class="size-8" />
    <div class="text-center text-sm text-muted-foreground">
      {m.common_imageError()}
    </div>
  </div>
{:else}
  {#if !loaded && !priority}
    <Skeleton class="size-full rounded-none" />
  {/if}
  <Image
    {src}
    {alt}
    {width}
    {height}
    {layout}
    {sizes}
    {priority}
    transformer={unoptimized ? original : cloudflare}
    breakpoints={unoptimized ? [] : undefined}
    unstyled
    class={cn(
      "size-full object-cover",
      !priority && "transition-opacity duration-300",
      !loaded && !priority ? "opacity-0" : "opacity-100",
      className,
    )}
    onload={() => (loadedSrc = src)}
    onerror={() => (failedSrc = src)}
    {...restProps}
  />
{/if}
