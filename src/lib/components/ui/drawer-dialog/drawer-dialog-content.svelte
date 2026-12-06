<script lang="ts">
  import * as Dialog from "#lib/components/ui/dialog/index.js";
  import * as Drawer from "#lib/components/ui/drawer/index.js";
  import { cn } from "#lib/utils/cn.js";
  import type { Snippet } from "svelte";
  import { isMobile } from "./context";

  let {
    class: className,
    showCloseButton,
    children,
  }: {
    class?: string;
    showCloseButton?: boolean;
    children: Snippet;
  } = $props();
</script>

{#if isMobile()}
  <Drawer.Content class={cn("px-4", className)}>
    {@render children()}
  </Drawer.Content>
{:else}
  <Dialog.Content class={className} {showCloseButton}>
    {@render children()}
  </Dialog.Content>
{/if}
