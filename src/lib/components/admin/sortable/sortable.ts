import {
  createChange,
  createReorder,
  definePrimitive,
  type ChangeDetails,
  type ReorderDraft,
  type ReorderOrientation,
  type ReorderReason,
} from "@ui-sdk/core";

export type SortableOptions = {
  /** The item keys in order. */
  value?: string[];
  onValueChange?: (
    value: string[],
    details: ChangeDetails<ReorderReason>,
  ) => void;
  orientation?: ReorderOrientation;
  /** Drag a copy of the item above the page, so it can leave a scrolling container, while the item marks its place. */
  preview?: boolean;
  /** What screen readers call an item while it moves. */
  label?: (key: string) => string | undefined;
};

/**
 * A list or grid reordered with the pointer or the keyboard: Space picks an
 * item up, the arrows move it, Space drops it and Escape puts it back.
 * `createReorder` does the work; this primitive only holds its state.
 */
export const sortable = definePrimitive({
  name: "sortable",
  options: {
    value: "list",
    onValueChange: "callback",
    orientation: "string",
    preview: "boolean",
    label: "callback",
  },
  controlled: ["value"],
  state: (options: SortableOptions) => ({
    value: options.value ?? [],
    moving: null as ReorderDraft | null,
  }),
  sync: (options) =>
    options.value === undefined ? {} : { value: options.value },
  api: (context) => {
    const change = createChange(context);
    return {
      reorder: createReorder(context, {
        slot: "item",
        key: "value",
        draft: "moving",
        set: (value, details) => change("value", value, details),
        orientation: () => context.options().orientation ?? "vertical",
        label: (key) => context.options().label?.(key),
        get preview() {
          return context.options().preview ?? false;
        },
      }),
    };
  },
  slots: (slot) => ({
    root: slot<{}, { order: string[]; dragging: string | null }>({
      state: (state, { api }) => ({
        order: api.reorder.order(state),
        dragging: state.moving?.pointer ? state.moving.key : null,
      }),
    }),
    item: slot<
      { value: string; handle?: boolean },
      { moving: boolean; dragging: boolean }
    >({
      props: { value: "string", handle: "boolean" },
      state: (state, { api, key }) => ({
        moving: api.reorder.moving(state, key),
        dragging: api.reorder.dragging(state, key),
      }),
      attrs: (state, { api, key, props }) => ({
        // with a handle, the handle takes focus and the keys; the item only moves
        tabindex: props.handle ? undefined : "0",
        "aria-roledescription": props.handle ? undefined : "sortable item",
        "data-moving": api.reorder.moving(state, key) ? "" : undefined,
        "data-dragging": api.reorder.dragging(state, key) ? "" : undefined,
        style: props.handle ? undefined : "touch-action:none",
      }),
      on: {
        keydown: (event, { api, key, props }) => {
          if (!props.handle) api.reorder.keydown(event, key);
        },
        pointerdown: (event, { api, key, props }) => {
          if (!props.handle) api.reorder.pointerdown(event, key);
        },
      },
      bind: (el, part) => part.api.reorder.bind(el, part),
    }),
    handle: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, { api, key }) => ({
        type: "button",
        "aria-roledescription": "sortable item handle",
        "aria-pressed": api.reorder.moving(state, key) ? "true" : undefined,
        style: "touch-action:none",
      }),
      on: {
        keydown: (event, { api, key }) => {
          api.reorder.keydown(event, key);
        },
        pointerdown: (event, { api, key }) =>
          api.reorder.pointerdown(event, key),
      },
    }),
  }),
});
