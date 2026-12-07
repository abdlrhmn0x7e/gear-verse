<script lang="ts">
  import { flip } from "svelte/animate";
  import { quartOut } from "svelte/easing";
  import { prefersReducedMotion } from "svelte/motion";
  import type { SvelteSet } from "svelte/reactivity";
  import type { CategoryTree } from "#lib/schemas/entities/category.ts";
  import { flattenCategories } from "./categories.ts";
  import { getCategoryDrop } from "./category-drop.svelte.ts";
  import CategoryTreeRow from "./category-tree-row.svelte";

  /**
   * The category tree, folded. A row's grip drags it, with its sub-categories,
   * onto another row to nest it there, or by Space and the arrow keys. Only the
   * parent is saved; siblings sort by name.
   */
  let {
    visible,
    searching,
    expanded,
    selectedId,
    onSelect,
    onAdd,
    onEdit,
    onDelete,
  }: {
    /** What the search leaves showing. */
    visible: CategoryTree[];
    /** Searching unfolds every branch so the matches show. */
    searching: boolean;
    /** The ids of the unfolded categories. */
    expanded: SvelteSet<number>;
    selectedId: number | undefined;
    onSelect: (category: CategoryTree) => void;
    onAdd: (category: CategoryTree) => void;
    onEdit: (category: CategoryTree) => void;
    onDelete: (category: CategoryTree) => void;
  } = $props();

  const drop = getCategoryDrop();

  // the rows on screen: those inside folded branches drop out, and those under a dragged category go with it
  const shown = $derived.by(() => {
    const folded: number[] = [];
    let carried: number | null = null;
    const dragged = drop.dragged?.kind === "category" ? drop.dragged.id : null;
    return flattenCategories(visible).flatMap(({ key, depth, category }) => {
      while (folded.length > 0 && folded.at(-1)! >= depth) folded.pop();
      if (carried !== null && depth <= carried) carried = null;
      if (category.id === dragged) carried = depth;
      const hasChildren = !!category.children?.length;
      const open = searching || expanded.has(category.id);
      const hidden = folded.length > 0;
      if (hidden || !open) folded.push(depth);
      if (hidden) return [];
      return [
        { key, depth, category, hasChildren, open, carried: carried !== null },
      ];
    });
  });

  $effect(() => {
    void shown;
    drop.restoreFocus();
  });
</script>

<div class="flex flex-col gap-px">
  {#each shown as row (row.key)}
    <!-- rows glide to their new place when a category moves, a branch folds or the search narrows -->
    <div
      animate:flip={{
        duration: prefersReducedMotion.current ? 0 : 200,
        easing: quartOut,
      }}
    >
      <CategoryTreeRow
        category={row.category}
        depth={row.depth}
        hasChildren={row.hasChildren}
        open={row.open}
        carried={row.carried}
        selected={selectedId === row.category.id}
        onToggle={() =>
          expanded.has(row.category.id)
            ? expanded.delete(row.category.id)
            : expanded.add(row.category.id)}
        onSelect={() => onSelect(row.category)}
        onAdd={() => onAdd(row.category)}
        onEdit={() => onEdit(row.category)}
        onDelete={() => onDelete(row.category)}
      />
    </div>
  {/each}
</div>
