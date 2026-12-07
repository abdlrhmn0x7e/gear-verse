<script lang="ts">
  import { usePart } from "@ui-sdk/svelte/primitive";
  import type { Snippet } from "svelte";
  import { cn } from "#lib/utils/cn.ts";
  import { sortable } from "./sortable.ts";

  let {
    value,
    handle = false,
    preview = false,
    class: className,
    children,
  }: {
    value: string;
    handle?: boolean;
    preview?: boolean;
    class?: string;
    children: Snippet<[{ moving: boolean; dragging: boolean }]>;
  } = $props();

  const part = usePart(sortable, "item", () => ({ value, handle }));
</script>

<!-- a dragged item follows the pointer by the offset createReorder writes into --drag-x and --drag-y; with
     `preview`, a copy (data-drag-preview) follows it instead, lifted, and the item stays behind to mark its place -->
<div
  role="listitem"
  data-sortable-key={value}
  {...part.slot({
    class: cn(
      "relative rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50 data-moving:z-10 data-moving:ring-2 data-moving:ring-ring data-dragging:cursor-grabbing",
      preview
        ? "transition-opacity duration-150 ease-out data-dragging:opacity-40 data-drag-preview:scale-[1.02] data-drag-preview:shadow-xl data-drag-preview:transition-[scale] starting:data-drag-preview:scale-100 motion-reduce:data-drag-preview:scale-100"
        : "data-dragging:translate-x-(--drag-x) data-dragging:translate-y-(--drag-y) data-dragging:shadow-lg",
      !handle && "cursor-grab select-none",
      className,
    ),
  })}
>
  {@render children(part.state)}
</div>
