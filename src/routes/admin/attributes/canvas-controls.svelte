<script lang="ts">
  import IconDragDrop from "~icons/tabler/drag-drop";
  import IconHandMove from "~icons/tabler/hand-move";
  import IconZoomIn from "~icons/tabler/zoom-in";
  import IconZoomOut from "~icons/tabler/zoom-out";
  import * as Card from "#lib/components/ui/card/index.ts";

  const controls = [
    { label: "Scroll Up To Zoom In", icon: IconZoomIn },
    { label: "Scroll Down To Zoom Out", icon: IconZoomOut },
    { label: "Drag To Pan Around", icon: IconHandMove },
    { label: "Shift + Drag To Select Multiple", icon: IconDragDrop },
  ];
</script>

<Card.Root
  class="absolute bottom-0 left-0 z-10 w-10 cursor-help overflow-hidden bg-card/90 p-1 shadow-lg ring-1 ring-black/8 backdrop-blur-md transition-[width] duration-300 hover:w-auto dark:ring-white/8"
>
  <Card.Content class="p-0">
    <ul>
      {#each controls as { label, icon: Icon } (label)}
        <li class="flex items-center gap-2 p-2">
          <Icon class="size-4 shrink-0" />
          <span class="truncate text-sm font-medium">{label}</span>
        </li>
      {/each}
    </ul>
  </Card.Content>
</Card.Root>
