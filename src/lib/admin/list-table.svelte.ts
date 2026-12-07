import type {
  OnChangeFn,
  PaginationState,
  SortingState,
  Updater,
} from "@tanstack/svelte-table";
import type { SetOptions } from "#lib/query-state.svelte.ts";

type Sort<Id extends string> = { id: Id; desc: boolean };

type ListParams<Id extends string> = {
  sort: Sort<Id> | null;
  page: number;
  set: (
    patch: { sort?: Sort<Id> | null; page?: number | null },
    options?: SetOptions,
  ) => Promise<void>;
};

const apply = <T>(updater: Updater<T>, current: T) =>
  typeof updater === "function" ? (updater as (old: T) => T)(current) : updater;

/**
 * Table options that keep a list's sort and page in the URL, through a `queryState` with `sort: sortBy([...])` and
 * `page: integer.default(1)`. A new sort goes back to the first page. Spread into `createTable`.
 */
export function urlListState<Id extends string>(
  params: ListParams<Id>,
  pageSize = 20,
) {
  const sorting = (): SortingState => (params.sort ? [params.sort] : []);
  const pagination = (): PaginationState => ({
    pageIndex: params.page - 1,
    pageSize,
  });

  const onSortingChange: OnChangeFn<SortingState> = (updater) => {
    // the table only sorts the columns it was given, the same ids the URL's parser accepts
    const [next] = apply(updater, sorting()) as Sort<Id>[];
    void params.set({ sort: next ?? null, page: null });
  };
  const onPaginationChange: OnChangeFn<PaginationState> = (updater) => {
    void params.set({ page: apply(updater, pagination()).pageIndex + 1 });
  };

  return {
    state: {
      get sorting() {
        return sorting();
      },
      get pagination() {
        return pagination();
      },
    },
    onSortingChange,
    onPaginationChange,
    // the URL owns the page; a new row set mustn't reset it behind its back
    autoResetPageIndex: false,
  };
}
