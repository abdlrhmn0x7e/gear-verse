<script lang="ts">
  import { NavigationMenu as NavigationMenuPrimitive } from "bits-ui";
  import { cn } from "#lib/utils/cn.ts";

  let {
    ref = $bindable(null),
    class: className,
    ...restProps
  }: NavigationMenuPrimitive.ViewportProps = $props();
</script>

<div class={cn("absolute start-0 top-full isolate z-50 flex justify-center")}>
  <NavigationMenuPrimitive.Viewport
    bind:ref
    data-slot="navigation-menu-viewport"
    class={cn(
      "origin-top-center surface-control relative mt-2 w-full overflow-hidden rounded-3xl text-popover-foreground duration-150 surface-floating [--surface-shadow:var(--shadow-lg)] data-open:animate-in data-open:zoom-in-90 data-closed:animate-out data-closed:zoom-out-90",
      "h-[calc(var(--bits-navigation-menu-viewport-height)_+_1rem)] md:w-[calc(var(--bits-navigation-menu-viewport-width)_+_1rem)]",
      className,
    )}
    {...restProps}
  />
</div>
