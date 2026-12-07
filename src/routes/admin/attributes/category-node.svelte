<script lang="ts">
  import IconFolder from "~icons/tabler/folder";
  import { Handle, Position, type NodeProps } from "@xyflow/svelte";
  import { iconsMap } from "#lib/icons-map.ts";
  import { cn } from "#lib/utils/cn.ts";
  import { nodeHandle, nodeSurface, type CategoryNode } from "./attributes.ts";

  let { data }: NodeProps<CategoryNode> = $props();

  const Icon = $derived(iconsMap.get(data.icon) ?? IconFolder);
</script>

<div
  class={cn(
    nodeSurface,
    "group flex w-[205px] items-center gap-2 px-3 py-2 text-sm font-medium transition-shadow hover:ring-primary/40 dark:hover:ring-primary/40",
  )}
>
  <Icon class="size-4 shrink-0 text-muted-foreground" />
  <span class="truncate">{data.name}</span>
  <Handle type="target" position={Position.Left} class={nodeHandle} />
</div>
