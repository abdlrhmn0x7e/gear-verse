<script lang="ts" generics="T extends { title?: string }">
  import CheckIcon from "~icons/lucide/check";
  import ChevronDownIcon from "~icons/lucide/chevron-down";
  import FileTextIcon from "~icons/lucide/file-text";
  import PencilIcon from "~icons/lucide/pencil";
  import PlusIcon from "~icons/lucide/plus";
  import Trash2Icon from "~icons/lucide/trash-2";
  import type { Draft } from "#lib/admin/drafts.svelte.ts";
  import { Button } from "#lib/components/ui/button/index.ts";
  import * as DropdownMenu from "#lib/components/ui/dropdown-menu/index.ts";
  import { Input } from "#lib/components/ui/input/index.ts";
  import { cn } from "#lib/utils/cn.ts";

  /** The "Drafts" menu: switch, rename or delete a saved draft, or start a new one. */
  let {
    drafts,
    activeId,
    onSelect,
    onCreate,
    onDelete,
    onRename,
  }: {
    drafts: Draft<T>[];
    activeId: string | null;
    onSelect: (id: string) => void;
    onCreate: () => void;
    onDelete: (id: string) => void;
    onRename: (id: string, name: string) => void;
  } = $props();

  let editingId = $state<string | null>(null);
  let editName = $state("");

  function timeAgo(timestamp: number) {
    const seconds = Math.floor((Date.now() - timestamp) / 1000);
    if (seconds < 60) return "just now";
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    return `${Math.floor(seconds / 86400)}d ago`;
  }

  function finishRename(id: string) {
    if (editName.trim()) onRename(id, editName.trim());
    editingId = null;
  }
</script>

<DropdownMenu.Root>
  <DropdownMenu.Trigger>
    {#snippet child({ props })}
      <Button {...props} variant="outline" size="sm">
        <FileTextIcon data-icon="inline-start" />
        Drafts
        <ChevronDownIcon data-icon="inline-end" />
      </Button>
    {/snippet}
  </DropdownMenu.Trigger>
  <DropdownMenu.Content align="end" class="w-72">
    <DropdownMenu.Group>
      <DropdownMenu.Label>Your Drafts</DropdownMenu.Label>
      <DropdownMenu.Separator />
      {#if drafts.length === 0}
        <p class="px-2 py-4 text-center text-sm text-muted-foreground">
          No drafts yet. Start typing to auto-save.
        </p>
      {:else}
        <div class="max-h-64 space-y-1 overflow-y-auto">
          {#each drafts as draft (draft.id)}
            <div
              class={cn(
                "group flex items-center gap-2 rounded-sm px-2 py-1.5 hover:bg-accent",
                activeId === draft.id && "bg-accent",
              )}
            >
              {#if editingId === draft.id}
                <div class="flex flex-1 items-center gap-1">
                  <!-- svelte-ignore a11y_autofocus -->
                  <Input
                    bind:value={editName}
                    aria-label="Draft name"
                    class="h-7 text-sm"
                    autofocus
                    onkeydown={(event) => {
                      // the menu's typeahead and Escape would take these keys
                      event.stopPropagation();
                      if (event.key === "Enter") finishRename(draft.id);
                      if (event.key === "Escape") editingId = null;
                    }}
                    onblur={() => finishRename(draft.id)}
                  />
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Save draft name"
                    onclick={() => finishRename(draft.id)}
                  >
                    <CheckIcon class="size-3" />
                  </Button>
                </div>
              {:else}
                <button
                  type="button"
                  class="flex flex-1 cursor-pointer flex-col items-start"
                  onclick={() => onSelect(draft.id)}
                >
                  <span class="text-sm font-medium">{draft.name}</span>
                  <span class="text-xs text-muted-foreground">
                    {timeAgo(draft.updatedAt)}
                    {#if draft.data.title}
                      · {draft.data.title.slice(0, 20)}{draft.data.title
                        .length > 20
                        ? "..."
                        : ""}
                    {/if}
                  </span>
                </button>
                <div
                  class="flex items-center gap-0.5 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100"
                >
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Rename {draft.name}"
                    onclick={() => {
                      editingId = draft.id;
                      editName = draft.name;
                    }}
                  >
                    <PencilIcon class="size-3" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Delete {draft.name}"
                    onclick={() => onDelete(draft.id)}
                  >
                    <Trash2Icon class="size-3" />
                  </Button>
                </div>
              {/if}
            </div>
          {/each}
        </div>
      {/if}
    </DropdownMenu.Group>
    <DropdownMenu.Separator />
    <DropdownMenu.Item onSelect={onCreate}>
      <PlusIcon class="size-4" />
      New Draft
    </DropdownMenu.Item>
  </DropdownMenu.Content>
</DropdownMenu.Root>
