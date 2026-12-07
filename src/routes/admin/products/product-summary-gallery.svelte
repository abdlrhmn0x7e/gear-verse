<script lang="ts">
  import ImageWithFallback from "#lib/components/image-with-fallback.svelte";
  import { cn } from "#lib/utils/cn.ts";

  let { photos, title }: { photos: string[]; title: string } = $props();

  let activeIndex = $state(0);
  const active = $derived(photos[activeIndex] ?? photos[0]);
</script>

<div class="flex flex-col gap-3">
  <!-- the well matches the drawer gray, so a hairline gives the photo its edge -->
  <div
    class="image-well relative aspect-[4/3] overflow-hidden rounded-3xl outline-1 -outline-offset-1 outline-image-outline"
  >
    {#key active}
      <ImageWithFallback
        src={active}
        alt={photos.length > 1
          ? `${title}, photo ${activeIndex + 1} of ${photos.length}`
          : title}
        width={1200}
        height={900}
        sizes="(min-width: 640px) 640px, 100vw"
        class="size-full rounded-none border-none bg-transparent p-[8%] [&_img]:object-contain"
      />
    {/key}
  </div>

  {#if photos.length > 1}
    <ul
      aria-label="Product photos"
      class="no-scrollbar -mx-1.5 flex gap-2 overflow-x-auto p-1.5"
    >
      {#each photos as photo, index (`${photo}-${index}`)}
        <li class="shrink-0">
          <button
            type="button"
            aria-label="Show photo {index + 1} of {photos.length}"
            aria-current={index === activeIndex}
            onclick={() => (activeIndex = index)}
            class={cn(
              "image-well block size-16 overflow-hidden rounded-2xl transition-[outline-color] duration-150",
              index === activeIndex
                ? "outline-2 outline-offset-2 outline-foreground"
                : "outline-1 -outline-offset-1 outline-image-outline hover:outline-foreground/40",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
            )}
          >
            <ImageWithFallback
              src={photo}
              alt=""
              width={128}
              height={128}
              class="size-full rounded-none border-none bg-transparent p-1.5 [&_img]:object-contain"
            />
          </button>
        </li>
      {/each}
    </ul>
  {/if}
</div>
