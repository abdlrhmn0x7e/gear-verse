<script lang="ts">
  import { Command as CommandPrimitive } from "bits-ui";
  import Tick02Icon from "~icons/hugeicons/tick-02";
  import { cn } from "#lib/utils/cn.ts";

  let {
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: CommandPrimitive.ItemProps = $props();
</script>

<CommandPrimitive.Item
  bind:ref
  data-slot="command-item"
  class={cn(
    "group/command-item relative flex cursor-default items-center gap-2.5 rounded-[14px] py-2 ps-3 pe-8 text-sm font-medium outline-hidden select-none has-data-[slot=command-shortcut]:pe-3 data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50 data-selected:bg-accent data-selected:text-accent-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    className,
  )}
  {...restProps}
>
  {@render children?.()}
  <span
    class="pointer-events-none absolute end-2 flex size-4 items-center justify-center group-has-data-[slot=command-shortcut]/command-item:hidden"
  >
    <Tick02Icon
      stroke-width="2"
      class="opacity-0 group-data-[checked=true]/command-item:opacity-100"
    />
  </span>
</CommandPrimitive.Item>
