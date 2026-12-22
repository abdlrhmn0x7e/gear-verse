<script lang="ts">
  import { BitsConfig } from "bits-ui";
  import { DrawerBackdrop, DrawerContent } from "@ui-sdk/svelte/drawer";
  import { cn } from "#lib/utils/cn.ts";
  import type { ComponentProps, Snippet } from "svelte";
  import { getDrawer } from "./context.ts";

  let {
    class: className,
    children,
    ...restProps
  }: Omit<
    ComponentProps<typeof DrawerContent>,
    "children" | "render" | "class"
  > & {
    class?: string;
    children?: Snippet;
  } = $props();

  const drawer = getDrawer()!;
</script>

<DrawerBackdrop
  data-slot="drawer-overlay"
  class="bg-black/30 data-nested:bg-black/15 data-nested:backdrop-blur-none supports-backdrop-filter:backdrop-blur-sm"
/>
<DrawerContent
  class={cn(
    "group/drawer-content relative flex h-auto flex-col bg-transparent p-4 text-sm surface-floating outline-none select-none before:absolute before:inset-2 before:-z-10 before:rounded-[28px] before:border before:border-(--floating-border) before:bg-popover before:bg-clip-padding before:shadow-2xl",
    // each drawer open over this one scales it down and moves it out by an edge, so the stack shows behind the top one
    "scale-[calc(1-var(--drawer-stack)*0.05)]",
    "data-[side=bottom]:origin-top data-[side=bottom]:[transform:translateY(calc(var(--drawer-stack)*-0.875rem))]",
    "data-[side=top]:origin-bottom data-[side=top]:[transform:translateY(calc(var(--drawer-stack)*0.875rem))]",
    "data-[side=left]:origin-right data-[side=left]:[transform:translateX(calc(var(--drawer-stack)*1.25rem))]",
    "data-[side=right]:origin-left data-[side=right]:[transform:translateX(calc(var(--drawer-stack)*-1.25rem))]",
    // a side sheet's width is --drawer-width, which the drawers inside it inherit, so a stack lines up
    // physical margins, as the viewport places a side sheet by its physical edge
    "data-[side=bottom]:mr-[env(safe-area-inset-right)] data-[side=bottom]:ml-[env(safe-area-inset-left)] data-[side=bottom]:max-h-[min(80svh,calc(100dvh-1.5rem))]",
    "data-[side=top]:mt-[env(safe-area-inset-top)] data-[side=top]:mr-[env(safe-area-inset-right)] data-[side=top]:ml-[env(safe-area-inset-left)] data-[side=top]:max-h-[min(80svh,calc(100dvh-1.5rem))]",
    "data-[side=left]:ml-[env(safe-area-inset-left)] data-[side=left]:h-full data-[side=left]:w-3/4 data-[side=left]:sm:max-w-(--drawer-width,28rem)",
    "data-[side=right]:mr-[env(safe-area-inset-right)] data-[side=right]:h-full data-[side=right]:w-3/4 data-[side=right]:sm:max-w-(--drawer-width,28rem)",
    className,
  )}
  {...restProps}
>
  {#snippet render({ props })}
    <div {...props} bind:this={drawer.content}>
      <div
        class="mx-auto mt-4 hidden h-1.5 w-[100px] shrink-0 rounded-full bg-foreground/15 group-data-[side=bottom]/drawer-content:block"
      ></div>
      <div
        data-slot="drawer-inner"
        class="flex min-h-0 flex-1 flex-col select-text group-data-dragging/drawer-content:select-none"
      >
        <!-- popovers, menus and selects opened inside portal into the sheet, so they share its top layer and the
             drawer doesn't read a press on them as a press outside -->
        <BitsConfig defaultPortalTo={drawer.content ?? "body"}>
          {@render children?.()}
        </BitsConfig>
      </div>
      <!-- Tops the content's bottom padding up to the home indicator's inset; a spacer rather than pb-[max(...)],
           which would override the padding each drawer sets -->
      <div
        aria-hidden="true"
        class="h-[max(0px,calc(env(safe-area-inset-bottom)-1rem))] shrink-0 group-data-[side=top]/drawer-content:hidden"
      ></div>
    </div>
  {/snippet}
</DrawerContent>
