<script lang="ts">
  import { Command as CommandPrimitive } from "bits-ui";
  import { cn } from "#lib/utils/cn.ts";

  let {
    ref = $bindable(null),
    class: className,
    ...restProps
  }: CommandPrimitive.ListProps = $props();
</script>

<CommandPrimitive.List
  bind:ref
  data-slot="command-list"
  class={cn(
    "no-scrollbar max-h-72 scroll-fade scroll-py-1.5 overflow-x-hidden overflow-y-auto outline-none",
    className,
  )}
  {...restProps}
/>
