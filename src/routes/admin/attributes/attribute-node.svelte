<script lang="ts">
  import IconKeyframe from "~icons/tabler/keyframe";
  import PencilIcon from "~icons/lucide/pencil";
  import Trash2Icon from "~icons/lucide/trash-2";
  import { Handle, Position, type NodeProps } from "@xyflow/svelte";
  import Heading from "#lib/components/heading.svelte";
  import { Badge } from "#lib/components/ui/badge/index.ts";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as Popover from "#lib/components/ui/popover/index.ts";
  import { cn } from "#lib/utils/cn.ts";
  import AddValueDialog from "./add-value-dialog.svelte";
  import AttributeTypeBadge from "./attribute-type-badge.svelte";
  import AttributeValues from "./attribute-values.svelte";
  import {
    getAttributeActions,
    nodeHandle,
    nodeSurface,
    type AttributeNode,
  } from "./attributes.ts";

  /** An attribute: press it for its values; hover it to edit or delete it; drag from its right edge to a category. */
  let { data }: NodeProps<AttributeNode> = $props();

  const actions = getAttributeActions();
</script>

<div class="group relative">
  <!-- beside the trigger rather than in it, so its buttons aren't nested in another -->
  <Badge
    variant="outline"
    class="absolute -top-7 left-1/2 z-10 max-h-6 -translate-x-1/2 px-1 text-xs font-medium opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100"
  >
    <Button
      variant="ghost"
      size="icon-xs"
      class="focus-visible:ring-0"
      aria-label="Edit {data.name}"
      onclick={() => actions.edit(data)}
    >
      <PencilIcon />
    </Button>
    <Button
      variant="ghost"
      size="icon-xs"
      class="focus-visible:ring-0"
      aria-label="Delete {data.name}"
      onclick={() => actions.remove(data)}
    >
      <Trash2Icon />
    </Button>
  </Badge>

  <Popover.Root>
    <Popover.Trigger
      class={cn(
        nodeSurface,
        "relative flex min-w-24 cursor-pointer items-center gap-2 px-3 py-2 text-sm font-medium whitespace-nowrap transition-shadow group-hover:ring-primary/40 dark:group-hover:ring-primary/40",
      )}
    >
      <IconKeyframe class="size-4 shrink-0 text-muted-foreground" />
      {data.name}
      <AttributeTypeBadge type={data.type} />
    </Popover.Trigger>

    <Popover.Content class="min-w-96" align="start">
      <div class="flex justify-between gap-4">
        <Heading level={5}>Attribute Values</Heading>
        <AddValueDialog attributeId={data.id} />
      </div>

      <AttributeValues attributeId={data.id} />
    </Popover.Content>
  </Popover.Root>

  <Handle type="source" position={Position.Right} class={nodeHandle} />
</div>
