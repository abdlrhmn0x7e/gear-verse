<script lang="ts">
  import type { ComponentProps } from "svelte";
  import ImageOffIcon from "~icons/lucide/image-off";
  import StoreImage from "./store-image.svelte";
  import { cn } from "#lib/utils/cn.ts";

  /** A store image in a small bordered box, with an icon in its place when there is no `src`, as for a brand logo. */
  let {
    src,
    class: className,
    ...restProps
  }: Omit<ComponentProps<typeof StoreImage>, "src"> & {
    src: string | null | undefined;
  } = $props();
</script>

{#if src}
  <div
    class={cn("size-8 overflow-hidden rounded-sm border bg-white", className)}
  >
    <StoreImage {src} {...restProps} />
  </div>
{:else}
  <div
    class={cn(
      "flex size-8 items-center justify-center overflow-hidden rounded-sm border",
      className,
    )}
  >
    <ImageOffIcon class="size-3/4 object-cover" />
  </div>
{/if}
