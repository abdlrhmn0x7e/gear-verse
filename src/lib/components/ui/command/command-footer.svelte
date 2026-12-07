<script lang="ts">
  import { cn, type WithElementRef } from "#lib/utils/cn.ts";
  import type { HTMLAttributes } from "svelte/elements";

  let {
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: WithElementRef<HTMLAttributes<HTMLDivElement>> = $props();
</script>

<div
  bind:this={ref}
  data-slot="command-footer"
  class={cn(
    // a drawer or dialog trigger is a button too, with its own data-slot
    "border-t p-1.5 [&>button]:w-full [&>button]:justify-start [&>button]:rounded-[14px] [&>button]:px-3",
    className,
  )}
  {...restProps}
>
  {@render children?.()}
</div>
