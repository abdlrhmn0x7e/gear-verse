<script lang="ts">
  import * as Drawer from "#lib/components/ui/drawer/index.ts";
  import { cn, type WithElementRef } from "#lib/utils/cn.ts";
  import type { HTMLAttributes } from "svelte/elements";
  import { SIDEBAR_WIDTH_MOBILE, useSidebar } from "./context.svelte.ts";

  let {
    ref = $bindable(null),
    side = "left",
    variant = "sidebar",
    collapsible = "offcanvas",
    class: className,
    children,
    ...restProps
  }: WithElementRef<HTMLAttributes<HTMLDivElement>> & {
    side?: "left" | "right";
    variant?: "sidebar" | "floating" | "inset";
    collapsible?: "offcanvas" | "icon" | "none";
  } = $props();

  const sidebar = useSidebar();
</script>

{#if collapsible === "none"}
  <div
    bind:this={ref}
    data-slot="sidebar"
    class={cn(
      "flex h-full w-(--sidebar-width) flex-col bg-sidebar text-sidebar-foreground",
      className,
    )}
    {...restProps}
  >
    {@render children?.()}
  </div>
{:else if sidebar.isMobile}
  <Drawer.Root
    swipeDirection={side}
    bind:open={() => sidebar.openMobile, sidebar.setOpenMobile}
  >
    <Drawer.Content
      data-sidebar="sidebar"
      data-slot="sidebar"
      data-mobile="true"
      class="p-2 text-sidebar-foreground before:bg-sidebar data-[side=left]:w-(--sidebar-width) data-[side=right]:w-(--sidebar-width)"
      style="--sidebar-width: {SIDEBAR_WIDTH_MOBILE};"
    >
      <Drawer.Header class="sr-only">
        <Drawer.Title>Sidebar</Drawer.Title>
        <Drawer.Description>Displays the mobile sidebar.</Drawer.Description>
      </Drawer.Header>
      <!-- clipped to the panel's rounding, so the sections' full-width hairlines end at its edge -->
      <div
        class="flex h-full w-full flex-col overflow-hidden rounded-[27px] [&_[data-sidebar=header]]:px-4 [&_[data-sidebar=header]]:pt-4"
      >
        {@render children?.()}
      </div>
    </Drawer.Content>
  </Drawer.Root>
{:else}
  <div
    bind:this={ref}
    class="group peer hidden text-sidebar-foreground md:block"
    data-state={sidebar.state}
    data-collapsible={sidebar.state === "collapsed" ? collapsible : ""}
    data-variant={variant}
    data-side={side}
    data-slot="sidebar"
  >
    <!-- holds the sidebar's room in the page on desktop -->
    <div
      data-slot="sidebar-gap"
      class={cn(
        "relative w-(--sidebar-width) bg-transparent transition-[width] duration-200 ease-linear",
        "group-data-[collapsible=offcanvas]:w-0",
        "group-data-[side=right]:rotate-180",
        variant === "floating"
          ? "group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4)))]"
          : variant === "inset"
            ? // one pixel past the collapsed column, so the card's outer ring isn't painted over
              "group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+1px)]"
            : "group-data-[collapsible=icon]:w-(--sidebar-width-icon)",
      )}
    ></div>
    <div
      data-slot="sidebar-container"
      data-side={side}
      class={cn(
        "fixed inset-y-0 z-20 hidden h-svh w-(--sidebar-width) transition-[left,right,width] duration-200 ease-linear data-[side=left]:start-0 data-[side=left]:group-data-[collapsible=offcanvas]:start-[calc(var(--sidebar-width)*-1)] data-[side=right]:end-0 data-[side=right]:group-data-[collapsible=offcanvas]:end-[calc(var(--sidebar-width)*-1)] md:flex",
        variant === "floating"
          ? "p-2 group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4))+2px)]"
          : variant === "inset"
            ? "p-2 group-data-[collapsible=icon]:w-(--sidebar-width-icon) group-data-[collapsible=icon]:px-0"
            : "group-data-[collapsible=icon]:w-(--sidebar-width-icon) group-data-[side=left]:border-e group-data-[side=right]:border-s",
        className,
      )}
      {...restProps}
    >
      <div
        data-sidebar="sidebar"
        data-slot="sidebar-inner"
        class="flex size-full flex-col bg-sidebar group-data-[variant=floating]:rounded-2xl group-data-[variant=floating]:shadow-sm group-data-[variant=floating]:ring-1 group-data-[variant=floating]:ring-sidebar-border"
      >
        {@render children?.()}
      </div>
    </div>
  </div>
{/if}
