<script lang="ts">
  import UnfoldMoreIcon from "~icons/hugeicons/unfold-more";
  import { fieldTriggerClassName } from "#lib/components/ui/select/field-trigger.ts";
  import { cn, type WithElementRef } from "#lib/utils/cn.ts";
  import type { HTMLButtonAttributes } from "svelte/elements";

  // The loading and error placeholders never open, so they report a closed popup
  let {
    ref = $bindable(null),
    class: className,
    size = "default",
    type = "button",
    "aria-expanded": ariaExpanded = false,
    children,
    ...restProps
  }: WithElementRef<HTMLButtonAttributes> & {
    size?: "sm" | "default";
  } = $props();
</script>

<button
  bind:this={ref}
  {type}
  role="combobox"
  aria-expanded={ariaExpanded}
  data-slot="command-trigger"
  data-size={size}
  class={cn(fieldTriggerClassName, "w-full min-w-0", className)}
  {...restProps}
>
  <span
    class="flex min-w-0 flex-1 items-center gap-2 overflow-hidden text-start"
  >
    {@render children?.()}
  </span>
  <UnfoldMoreIcon
    stroke-width="2"
    class="pointer-events-none size-4 text-muted-foreground"
  />
</button>
