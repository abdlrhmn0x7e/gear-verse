<script lang="ts">
  import { DrawerTitle } from "@ui-sdk/svelte/drawer";
  import { cn } from "#lib/utils/cn.js";
  import type { ComponentProps } from "svelte";

  let { class: className, ...restProps }: ComponentProps<typeof DrawerTitle> =
    $props();
</script>

<DrawerTitle
  class={cn("font-heading text-base font-medium text-foreground", className)}
  {...restProps}
/>
