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
    "border-t p-1.5 *:data-[slot=button]:w-full *:data-[slot=button]:justify-start *:data-[slot=button]:rounded-[14px] *:data-[slot=button]:px-3",
    className,
  )}
  {...restProps}
>
  {@render children?.()}
</div>
