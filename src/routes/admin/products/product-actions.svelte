<script lang="ts">
  import CheckCircleIcon from "~icons/lucide/check-circle";
  import CopyIcon from "~icons/lucide/copy";
  import MoreHorizontalIcon from "~icons/lucide/more-horizontal";
  import PencilIcon from "~icons/lucide/pencil";
  import PinIcon from "~icons/lucide/pin";
  import PinOffIcon from "~icons/lucide/pin-off";
  import TrashIcon from "~icons/lucide/trash";
  import XCircleIcon from "~icons/lucide/x-circle";
  import { Clipboard } from "#lib/admin/clipboard.svelte.ts";
  import type { ProductRow } from "#lib/admin/products/products.ts";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as DropdownMenu from "#lib/components/ui/dropdown-menu/index.ts";
  import * as Tooltip from "#lib/components/ui/tooltip/index.ts";

  // the page holds one publish and one delete dialog for every row
  let {
    product,
    onPin,
    onPublish,
    onDelete,
  }: {
    product: ProductRow;
    onPin: () => void;
    onPublish: () => void;
    onDelete: () => void;
  } = $props();

  const clipboard = new Clipboard();
  const pinned = $derived(product.pinnedPosition !== null);
  const pinLabel = $derived(pinned ? "Unpin" : "Pin to home");
</script>

<div class="flex justify-end gap-1">
  <Tooltip.Root>
    <Tooltip.Trigger>
      {#snippet child({ props })}
        <Button
          {...props}
          variant="ghost"
          size="icon-sm"
          aria-label={pinLabel}
          onclick={onPin}
        >
          {#if pinned}<PinOffIcon />{:else}<PinIcon />{/if}
        </Button>
      {/snippet}
    </Tooltip.Trigger>
    <Tooltip.Content>{pinLabel}</Tooltip.Content>
  </Tooltip.Root>

  <DropdownMenu.Root>
    <DropdownMenu.Trigger>
      {#snippet child({ props })}
        <Button {...props} variant="ghost" size="icon-sm" aria-label="Open menu">
          <MoreHorizontalIcon />
        </Button>
      {/snippet}
    </DropdownMenu.Trigger>
    <DropdownMenu.Content align="end">
      <DropdownMenu.Group class="max-w-3xs space-y-1">
        <DropdownMenu.Label>Product Actions</DropdownMenu.Label>
        <DropdownMenu.Item class="w-full justify-start">
          {#snippet child({ props })}
            <a {...props} href="/admin/products/{product.id}">
              <PencilIcon class="text-muted-foreground" />
              Edit
            </a>
          {/snippet}
        </DropdownMenu.Item>
        <DropdownMenu.Item
          class="w-full justify-start"
          onSelect={() =>
            clipboard.copy(
              `${window.location.origin}/products/${product.slug}`,
              {
                success: "Product link copied to clipboard",
                error: "Couldn't copy the product link. Try again.",
              },
            )}
        >
          <CopyIcon />
          Copy Product Link
        </DropdownMenu.Item>
        <DropdownMenu.Item onSelect={onPublish}>
          {#if product.published}<XCircleIcon />{:else}<CheckCircleIcon />{/if}
          {product.published ? "Unpublish product" : "Publish product"}
        </DropdownMenu.Item>
        <DropdownMenu.Item variant="destructive" onSelect={onDelete}>
          <TrashIcon />
          Delete Product
        </DropdownMenu.Item>
      </DropdownMenu.Group>
    </DropdownMenu.Content>
  </DropdownMenu.Root>
</div>
