<script lang="ts" module>
  import { tv } from "tailwind-variants/lite";
  import { cn } from "#lib/utils/cn.js";

  export const navigationMenuTriggerStyle = tv({
    base: "group/navigation-menu-trigger inline-flex h-9 w-max items-center justify-center rounded-3xl px-4.5 py-2.5 text-sm font-medium transition-all outline-none hover:bg-muted focus:bg-muted focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-1 disabled:pointer-events-none disabled:opacity-50 data-open:bg-muted/50 data-open:hover:bg-muted data-open:focus:bg-muted",
  });
</script>

<script lang="ts">
  import { NavigationMenu as NavigationMenuPrimitive } from "bits-ui";
  import ArrowDown01Icon from "~icons/hugeicons/arrow-down-01";
  let {
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: NavigationMenuPrimitive.TriggerProps = $props();
</script>

<NavigationMenuPrimitive.Trigger
  bind:ref
  data-slot="navigation-menu-trigger"
  class={cn(navigationMenuTriggerStyle(), "group", className)}
  {...restProps}
>
  {@render children?.()}
  <ArrowDown01Icon
    stroke-width="2"
    class="relative top-px ms-1 size-3 transition duration-300 group-data-open/navigation-menu-trigger:rotate-180"
    aria-hidden="true"
  />
</NavigationMenuPrimitive.Trigger>
