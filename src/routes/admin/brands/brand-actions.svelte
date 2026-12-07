<script lang="ts">
  import MoreHorizontalIcon from "~icons/lucide/more-horizontal";
  import PencilIcon from "~icons/lucide/pencil";
  import Trash2Icon from "~icons/lucide/trash-2";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as DropdownMenu from "#lib/components/ui/dropdown-menu/index.ts";
  import * as Tooltip from "#lib/components/ui/tooltip/index.ts";
  import type { BrandRow } from "./brands.ts";

  // the page holds one edit drawer and one delete dialog for every row
  let {
    brand,
    onEdit,
    onDelete,
  }: { brand: BrandRow; onEdit: () => void; onDelete: () => void } = $props();

  const isUsed = $derived(brand.productCount > 0);
</script>

<DropdownMenu.Root>
  <DropdownMenu.Trigger>
    {#snippet child({ props })}
      <Button {...props} variant="ghost" size="icon-sm">
        <span class="sr-only">Actions for {brand.name}</span>
        <MoreHorizontalIcon />
      </Button>
    {/snippet}
  </DropdownMenu.Trigger>
  <DropdownMenu.Content align="end" class="w-56">
    <DropdownMenu.Group>
      <DropdownMenu.Label class="truncate">{brand.name}</DropdownMenu.Label>
      <DropdownMenu.Item onSelect={onEdit}>
        <PencilIcon />
        Edit
      </DropdownMenu.Item>
    </DropdownMenu.Group>
    <DropdownMenu.Separator />
    <Tooltip.Root disabled={!isUsed}>
      <Tooltip.Trigger>
        {#snippet child({ props })}
          <DropdownMenu.Item
            {...props}
            variant="destructive"
            disabled={isUsed}
            class="data-disabled:pointer-events-auto"
            onSelect={onDelete}
          >
            <Trash2Icon />
            Delete
          </DropdownMenu.Item>
        {/snippet}
      </Tooltip.Trigger>
      <Tooltip.Content>
        This brand is used by {brand.productCount}
        {brand.productCount === 1 ? "product" : "products"}. Move its products
        to another brand first.
      </Tooltip.Content>
    </Tooltip.Root>
  </DropdownMenu.Content>
</DropdownMenu.Root>
