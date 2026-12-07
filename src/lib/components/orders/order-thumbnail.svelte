<script lang="ts">
  import PackageIcon from "~icons/lucide/package";
  import ImageWithFallback from "#lib/components/image-with-fallback.svelte";
  import { cn } from "#lib/utils/cn.ts";

  /** A product photo in the image well, or a package mark for a product without one. */
  let {
    src,
    alt,
    size,
  }: {
    src: string | null;
    alt: string;
    /** the rendered size in CSS pixels */
    size: 56 | 64;
  } = $props();
</script>

<div
  class={cn(
    "image-well shrink-0 overflow-hidden rounded-xl outline-1 -outline-offset-1 outline-image-outline",
    size === 56 ? "size-14" : "size-16",
  )}
>
  {#if src}
    <ImageWithFallback
      {src}
      {alt}
      class="size-full rounded-none border-none object-contain"
      width={size * 2}
      height={size * 2}
    />
  {:else}
    <span
      role={alt ? "img" : undefined}
      aria-label={alt || undefined}
      class="flex size-full items-center justify-center text-(--neutral-500)"
    >
      <PackageIcon class="size-1/3" stroke-width="1.5" />
    </span>
  {/if}
</div>
