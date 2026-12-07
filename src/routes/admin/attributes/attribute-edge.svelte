<script lang="ts">
  import XIcon from "~icons/lucide/x";
  import {
    BaseEdge,
    EdgeLabel,
    getStraightPath,
    useNodesData,
    useSvelteFlow,
    type EdgeProps,
  } from "@xyflow/svelte";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { cn } from "#lib/utils/cn.ts";

  /**
   * A connection between an attribute and a category. Its remove button stays
   * out of the way until the edge is hovered or selected, or the button itself
   * takes keyboard focus. Removing goes through Svelte Flow, so the canvas's
   * `ondelete` disconnects it on the server like the Backspace key does.
   */
  let {
    id,
    source,
    target,
    sourceX,
    sourceY,
    targetX,
    targetY,
    selected,
  }: EdgeProps = $props();

  const { deleteElements } = useSvelteFlow();
  const ends = useNodesData(() => ({ nodeIds: [source, target] }));
  let hovered = $state(false);

  const [edgePath, labelX, labelY] = $derived(
    getStraightPath({ sourceX, sourceY, targetX, targetY }),
  );
  const names = $derived(
    ends.current.map((node) => (node.data as { name?: string }).name),
  );
  const label = $derived(
    names[0] && names[1]
      ? `Remove ${names[0]} from ${names[1]}`
      : "Remove connection",
  );
</script>

<BaseEdge {id} path={edgePath} interactionWidth={0} />
<!-- a wider invisible line, so the edge is easy to hover -->
<path
  role="presentation"
  d={edgePath}
  fill="none"
  stroke="transparent"
  stroke-width={20}
  class="svelte-flow__edge-interaction"
  onmouseenter={() => (hovered = true)}
  onmouseleave={() => (hovered = false)}
/>
<EdgeLabel
  x={labelX}
  y={labelY}
  transparent
  class="nodrag nopan p-0"
  style="z-index: 50"
  role="presentation"
  onmouseenter={() => (hovered = true)}
  onmouseleave={() => (hovered = false)}
>
  <Button
    variant="outline"
    size="icon-xs"
    class={cn(
      "relative size-5 rounded-full bg-popover text-muted-foreground opacity-0 transition-opacity after:absolute after:-inset-1 hover:text-destructive focus:opacity-100 [&_svg:not([class*='size-'])]:size-3",
      (hovered || selected) && "opacity-100",
    )}
    aria-label={label}
    onclick={() => void deleteElements({ edges: [{ id }] })}
  >
    <XIcon />
  </Button>
</EdgeLabel>
