<script lang="ts">
  import IconFolders from "~icons/tabler/folders";
  import type { NodeProps } from "@xyflow/svelte";
  import { Badge } from "#lib/components/ui/badge/index.ts";
  import type { LayoutNode } from "./attributes.ts";

  let { data, width, height }: NodeProps<LayoutNode> = $props();
</script>

<!-- A container, not a node: a dashed edge round a faint fill. -->
<div
  class="relative rounded-2xl border border-dashed border-foreground/25 bg-foreground/[0.025]"
  style:width="{width}px"
  style:height="{height}px"
>
  <Badge
    variant="outline"
    class="absolute -top-2.5 left-4 bg-background font-medium"
  >
    <IconFolders />
    {data.label}
  </Badge>
</div>
