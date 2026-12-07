import { getContext, setContext } from "svelte";

/** Rows a person can drag into a new order, by pointer or with the arrow keys on a `DataGridRowHandle`. */
export type RowReorder = {
  /** Row ids in their current order. */
  ids: string[];
  /** Called once a row is dropped on another row, or stepped past one with an arrow key. */
  onMove: (activeId: string, overId: string) => void;
  /** Whether `activeId` may land on `overId`; every move is allowed without it. */
  canMove?: (activeId: string, overId: string) => boolean;
};

const KEY = Symbol("data-grid-reorder");

/** The drag in progress, shared by the grid's rows and their handles. */
export class ReorderState {
  activeId = $state<string | null>(null);
  overId = $state<string | null>(null);

  constructor(readonly get: () => RowReorder | undefined) {}

  allows(activeId: string, overId: string) {
    return (
      activeId !== overId && (this.get()?.canMove?.(activeId, overId) ?? true)
    );
  }
}

export const setReorder = (state: ReorderState) => setContext(KEY, state);
export const getReorder = () => getContext<ReorderState | undefined>(KEY);
