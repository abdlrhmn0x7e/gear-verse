<script lang="ts">
  import { DrawerDescription } from "@ui-sdk/svelte/drawer";
  import { cn } from "#lib/utils/cn.js";
  import type { ComponentProps } from "svelte";

  let {
    class: className,
    ...restProps
  }: ComponentProps<typeof DrawerDescription> = $props();
</script>

<DrawerDescription
  class={cn("text-sm text-muted-foreground", className)}
  {...restProps}
/>
