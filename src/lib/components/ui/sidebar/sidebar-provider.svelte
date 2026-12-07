<script lang="ts">
  import { cn, type WithElementRef } from "#lib/utils/cn.ts";
  import type { HTMLAttributes } from "svelte/elements";
  import {
    SIDEBAR_WIDTH,
    SIDEBAR_WIDTH_ICON,
    SidebarState,
    setSidebar,
  } from "./context.svelte.ts";

  let {
    ref = $bindable(null),
    open = $bindable(true),
    onOpenChange,
    class: className,
    style,
    children,
    ...restProps
  }: WithElementRef<HTMLAttributes<HTMLDivElement>> & {
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
  } = $props();

  const sidebar = setSidebar(
    new SidebarState(
      () => open,
      (value) => {
        open = value;
        onOpenChange?.(value);
      },
    ),
  );
</script>

<svelte:window onkeydown={sidebar.handleShortcut} />

<div
  bind:this={ref}
  data-slot="sidebar-wrapper"
  style="--sidebar-width: {SIDEBAR_WIDTH}; --sidebar-width-icon: {SIDEBAR_WIDTH_ICON}; {style ??
    ''}"
  class={cn(
    "group/sidebar-wrapper flex min-h-svh w-full has-data-[variant=inset]:bg-sidebar",
    className,
  )}
  {...restProps}
>
  {@render children?.()}
</div>
