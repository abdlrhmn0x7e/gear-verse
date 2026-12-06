<script lang="ts">
  import { Select as SelectPrimitive } from "bits-ui";
  import Tick02Icon from "~icons/hugeicons/tick-02";
  import { cn, type WithoutChild } from "#lib/utils/cn.ts";

  let {
    ref = $bindable(null),
    class: className,
    value,
    label,
    children: childrenProp,
    ...restProps
  }: WithoutChild<SelectPrimitive.ItemProps> = $props();
</script>

<SelectPrimitive.Item
  bind:ref
  {value}
  {label}
  data-slot="select-item"
  class={cn(
    "relative flex w-full cursor-default items-center gap-2.5 rounded-[14px] py-2 ps-3 pe-8 text-sm font-medium outline-hidden select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground not-data-[variant=destructive]:data-highlighted:**:text-accent-foreground pointer-coarse:py-3 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    className,
  )}
  {...restProps}
>
  {#snippet children({ selected, highlighted })}
    <span class="flex items-center gap-2 whitespace-nowrap">
      {#if childrenProp}
        {@render childrenProp({ selected, highlighted })}
      {:else}
        {label || value}
      {/if}
    </span>
    {#if selected}
      <span
        class="pointer-events-none absolute end-2 flex size-4 items-center justify-center"
      >
        <Tick02Icon stroke-width="2" class="pointer-events-none" />
      </span>
    {/if}
  {/snippet}
</SelectPrimitive.Item>
