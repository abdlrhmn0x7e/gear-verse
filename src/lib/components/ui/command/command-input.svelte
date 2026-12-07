<script lang="ts">
  import { Command as CommandPrimitive } from "bits-ui";
  import Search01Icon from "~icons/hugeicons/search-01";
  import { cn } from "#lib/utils/cn.ts";

  let {
    ref = $bindable(null),
    value = $bindable(""),
    class: className,
    ...restProps
  }: CommandPrimitive.InputProps = $props();
</script>

<!-- The search is the menu's header row rather than a field inside it, like the storefront search: the trigger opens
     into it, so it has no box or focus ring of its own, only the hairline under it -->
<div
  data-slot="command-input-wrapper"
  class="flex h-11 shrink-0 items-center gap-2.5 border-b px-4.5"
>
  <Search01Icon
    stroke-width="2"
    class="size-4 shrink-0 text-muted-foreground"
  />
  <CommandPrimitive.Input
    bind:ref
    bind:value
    data-slot="command-input"
    class={cn(
      "h-full w-full min-w-0 bg-transparent text-sm outline-hidden placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50",
      className,
    )}
    {...restProps}
  />
</div>
