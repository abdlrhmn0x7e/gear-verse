<script lang="ts">
  import { usePart } from "@ui-sdk/svelte/primitive";
  import GripVerticalIcon from "~icons/lucide/grip-vertical";
  import { cn } from "#lib/utils/cn.ts";
  import { sortable } from "./sortable.ts";

  let { value, class: className }: { value: string; class?: string } = $props();

  const part = usePart(sortable, "handle", () => ({ value }));
</script>

<button
  aria-label="Drag to reorder"
  {...part.slot({
    class: cn(
      "flex cursor-grab items-center justify-center rounded-md text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 active:cursor-grabbing [&_svg]:size-4",
      className,
    ),
  })}
>
  <GripVerticalIcon />
</button>
