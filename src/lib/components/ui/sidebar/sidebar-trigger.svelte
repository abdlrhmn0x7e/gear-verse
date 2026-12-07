<script lang="ts">
  import LayoutAlignLeftIcon from "~icons/hugeicons/layout-align-left";
  import LayoutAlignRightIcon from "~icons/hugeicons/layout-align-right";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as Tooltip from "#lib/components/ui/tooltip/index.ts";
  import { cn } from "#lib/utils/cn.ts";
  import { useSidebar } from "./context.svelte.ts";

  let { class: className }: { class?: string } = $props();

  const sidebar = useSidebar();
</script>

<Tooltip.Root>
  <Tooltip.Trigger>
    {#snippet child({ props })}
      <Button
        {...props}
        data-sidebar="trigger"
        data-slot="sidebar-trigger"
        variant="ghost"
        size="icon-sm"
        class={cn(
          className,
          "cursor-w-resize rtl:cursor-e-resize",
          !sidebar.open && "cursor-e-resize rtl:cursor-w-resize",
        )}
        onclick={sidebar.toggle}
      >
        {#if sidebar.open}
          <LayoutAlignLeftIcon stroke-width="2" />
        {:else}
          <LayoutAlignRightIcon stroke-width="2" />
        {/if}
        <span class="sr-only">Toggle Sidebar</span>
      </Button>
    {/snippet}
  </Tooltip.Trigger>
  <Tooltip.Content
    >{sidebar.open ? "Close sidebar" : "Open sidebar"}</Tooltip.Content
  >
</Tooltip.Root>
