<script lang="ts">
  import * as Dialog from "#lib/components/ui/dialog/index.ts";
  import * as Drawer from "#lib/components/ui/drawer/index.ts";
  import type { Snippet } from "svelte";
  import { setIsDrawer } from "./context";

  let {
    open = $bindable(false),
    onOpenChange,
    children,
  }: {
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    children?: Snippet;
  } = $props();

  const drawer = setIsDrawer();
</script>

{#if drawer.current}
  <Drawer.Root bind:open onOpenChange={(next) => onOpenChange?.(next)}>
    {@render children?.()}
  </Drawer.Root>
{:else}
  <Dialog.Root bind:open {onOpenChange}>{@render children?.()}</Dialog.Root>
{/if}
