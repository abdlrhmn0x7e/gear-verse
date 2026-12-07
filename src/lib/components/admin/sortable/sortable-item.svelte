<script lang="ts">
  import { usePart } from "@ui-sdk/svelte/primitive";
  import type { Snippet } from "svelte";
  import { cn } from "#lib/utils/cn.ts";
  import { sortable } from "./sortable.ts";

  let {
    value,
    handle = false,
    class: className,
    children,
  }: {
    value: string;
    handle?: boolean;
    class?: string;
    children: Snippet<[{ moving: boolean; dragging: boolean }]>;
  } = $props();

  const part = usePart(sortable, "item", () => ({ value, handle }));
</script>

<!-- a dragged item follows the pointer by the offset createReorder writes into --drag-x and --drag-y -->
<div
  role="listitem"
  {...part.slot({
    class: cn(
      "relative rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50 data-moving:z-10 data-moving:ring-2 data-moving:ring-ring data-dragging:translate-x-(--drag-x) data-dragging:translate-y-(--drag-y) data-dragging:cursor-grabbing data-dragging:shadow-lg",
      !handle && "cursor-grab select-none",
      className,
    ),
  })}
>
  {@render children(part.state)}
</div>
