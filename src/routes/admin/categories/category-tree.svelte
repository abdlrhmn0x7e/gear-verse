<script lang="ts">
  import { usePart, usePrimitive } from "@ui-sdk/svelte/primitive";
  import { setContext } from "svelte";
  import { SvelteSet } from "svelte/reactivity";
  import type { CategoryTree } from "#lib/schemas/entities/category.ts";
  import { findParentCategory, flattenCategories } from "./categories.ts";
  import { categoryTree, type TreeMove } from "./category-tree.ts";
  import CategoryTreeRow from "./category-tree-row.svelte";

  /**
   * The category tree, folded. A row's grip drags it, with its sub-categories,
   * to a new parent: sideways to nest or lift it a level, or by Space and the
   * arrow keys. Only the parent is saved; siblings sort by name.
   */
  let {
    categories,
    visible,
    searching,
    selectedId,
    onSelect,
    onMove,
    onAdd,
    onEdit,
    onDelete,
  }: {
    /** The whole tree, to find a category's parent. */
    categories: CategoryTree[];
    /** What the search leaves showing. */
    visible: CategoryTree[];
    /** Searching unfolds every branch so the matches show. */
    searching: boolean;
    selectedId: number | undefined;
    onSelect: (category: CategoryTree) => void;
    onMove: (move: {
      id: number;
      parentId: number | null;
      index: number;
    }) => void;
    onAdd: (category: CategoryTree) => void;
    onEdit: (category: CategoryTree) => void;
    onDelete: (category: CategoryTree) => void;
  } = $props();

  const id = $props.id();
  const expanded = new SvelteSet<number>();

  const flat = $derived(flattenCategories(visible));
  const byKey = $derived(new Map(flat.map((row) => [row.key, row.category])));

  function drop({ key, parent, index }: TreeMove) {
    const category = byKey.get(key);
    if (!category) return;
    const parentId = parent === null ? null : Number(parent);
    // a move between siblings changes nothing that is stored
    if ((findParentCategory(categories, category.id)?.id ?? null) === parentId)
      return;
    if (parentId !== null) expanded.add(parentId);
    onMove({ id: category.id, parentId, index });
  }

  const instance = usePrimitive(categoryTree, () => ({
    id,
    value: flat.map(({ key, depth }) => ({ key, depth })),
    label: (key: string) => byKey.get(key)?.name,
    onValueChange: (_rows, details) => drop(details),
  }));
  setContext(categoryTree, instance);
  const root = usePart(instance, "root");

  // the rows as they show now (the dragged ones where they would land), minus those inside folded branches
  const shown = $derived.by(() => {
    const folded: number[] = [];
    return root.state.rows.flatMap(({ key, depth }) => {
      while (folded.length > 0 && folded.at(-1)! >= depth) folded.pop();
      const category = byKey.get(key);
      // the row being moved shows wherever it goes, folded parent or not
      const hidden = folded.length > 0 && key !== root.state.moving;
      const hasChildren = !!category?.children?.length;
      const open = searching || (!!category && expanded.has(category.id));
      if (hidden || !open) folded.push(depth);
      if (hidden || !category) return [];
      return [{ key, depth, category, hasChildren, open }];
    });
  });
</script>

<div {...root.slot({ class: "flex flex-col gap-px" })}>
  {#each shown as row (row.key)}
    <CategoryTreeRow
      category={row.category}
      depth={row.depth}
      hasChildren={row.hasChildren}
      open={row.open}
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
  {/each}
</div>
