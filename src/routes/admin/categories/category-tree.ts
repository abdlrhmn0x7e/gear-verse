import {
  createChange,
  createTreeReorder,
  definePrimitive,
  type ChangeDetails,
  type TreePlace,
  type TreeReorderDraft,
  type TreeReorderReason,
  type TreeReorderRow,
} from "@ui-sdk/core";

export type TreeMove = TreePlace & { key: string };

export type CategoryTreeOptions = {
  /** Every row in reading order, collapsed ones included; only rendered rows take part. */
  value?: TreeReorderRow[];
  onValueChange?: (
    value: TreeReorderRow[],
    details: ChangeDetails<TreeReorderReason> & TreeMove,
  ) => void;
  /** What screen readers call a row while it moves. */
  label?: (key: string) => string | undefined;
};

/**
 * The category tree's drag: a row's grip picks it up with everything under
 * it, by pointer or by Space, then Up and Down move it between the rows on
 * screen and Left and Right take it out a level and in one. `createTreeReorder`
 * does the work; this primitive only holds its state.
 */
export const categoryTree = definePrimitive({
  name: "category-tree",
  options: {
    value: "list",
    onValueChange: "callback",
    label: "callback",
  },
  controlled: ["value"],
  state: (options: CategoryTreeOptions) => ({
    value: options.value ?? [],
    moving: null as TreeReorderDraft | null,
  }),
  sync: (options) =>
    options.value === undefined ? {} : { value: options.value },
  api: (context) => {
    const change = createChange(context);
    return {
      tree: createTreeReorder(context, {
        key: "value",
        draft: "moving",
        set: (value, details) => change("value", value, details),
        label: (key) => context.options().label?.(key),
        preview: true,
      }),
    };
  },
  slots: (slot) => ({
    root: slot<{}, { rows: TreeReorderRow[]; moving: string | null }>({
      state: (state, { api }) => ({
        rows: api.tree.rows(state),
        moving: state.moving?.key ?? null,
      }),
    }),
    row: slot<{ value: string }, { moving: boolean; dragging: boolean }>({
      props: { value: "string" },
      state: (state, { api, key }) => ({
        moving: api.tree.moving(state, key),
        dragging: api.tree.dragging(state, key),
      }),
      attrs: (state, { api, key }) => ({
        "data-moving": api.tree.moving(state, key) ? "" : undefined,
        "data-dragging": api.tree.dragging(state, key) ? "" : undefined,
      }),
      bind: (el, { api, key }) => api.tree.bind(el, key),
    }),
    handle: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, { api, key }) => ({
        type: "button",
        "aria-roledescription": "sortable item handle",
        "aria-pressed": api.tree.moving(state, key) ? "true" : undefined,
        style: "touch-action:none",
      }),
      on: {
        keydown: (event, { api, key }) => {
          api.tree.keydown(event, key);
        },
        pointerdown: (event, { api, key }) => api.tree.pointerdown(event, key),
      },
    }),
  }),
});
