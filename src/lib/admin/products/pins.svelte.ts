import {
  createMutation,
  useQueryClient,
  type InfiniteData,
  type QueryKey,
} from "@tanstack/svelte-query";
import { toast } from "#lib/components/ui/toast/index.ts";
import { trpc } from "#lib/trpc.ts";
import {
  pagesRoot,
  pinnedRoot,
  type ProductRow,
  type ProductsPage,
} from "./products.ts";

type Pages = InfiniteData<ProductsPage>;
type Snapshot = [QueryKey, unknown][];

// one at a time, so a quick second drag can't land before the first
const scope = { id: "pinned-products" };

const mapRows = (data: Pages, fn: (rows: ProductRow[]) => ProductRow[]) => ({
  ...data,
  pages: data.pages.map((page) => ({ ...page, data: fn(page.data) })),
});

/**
 * Pin, unpin and reorder with the list updated before the server answers. The pinned group and the paged rows below
 * it are separate queries, so a pin moves the row from one to the other; a failure puts both back. Call it in a
 * component.
 */
export function createProductPins() {
  const queryClient = useQueryClient();
  const pinned = { queryKey: pinnedRoot };
  const pages = { queryKey: pagesRoot };

  async function applyOptimistic(edit: {
    pinned: (rows: ProductRow[]) => ProductRow[];
    pages?: (data: Pages) => Pages;
  }) {
    await Promise.all([
      queryClient.cancelQueries(pinned),
      queryClient.cancelQueries(pages),
    ]);
    const snapshot: Snapshot = [
      ...queryClient.getQueriesData(pinned),
      ...queryClient.getQueriesData(pages),
    ];
    queryClient.setQueriesData<ProductRow[]>(
      pinned,
      (rows) => rows && edit.pinned(rows),
    );
    if (edit.pages) {
      const update = edit.pages;
      queryClient.setQueriesData<Pages>(pages, (data) => data && update(data));
    }
    return { snapshot };
  }

  const rollback = (context: { snapshot: Snapshot } | undefined) =>
    context?.snapshot.forEach(([key, data]) =>
      queryClient.setQueryData(key, data),
    );

  function findRow(id: number) {
    return [
      ...queryClient
        .getQueriesData<ProductRow[]>(pinned)
        .flatMap(([, rows]) => rows ?? []),
      ...queryClient
        .getQueriesData<Pages>(pages)
        .flatMap(([, data]) => data?.pages.flatMap((page) => page.data) ?? []),
    ].find((row) => row.id === id);
  }

  const onSettled = async () => {
    // a later pin or move is still queued; its own refetch covers this one
    const queued = queryClient.isMutating({
      predicate: (mutation) => mutation.options.scope?.id === scope.id,
    });
    if (queued > 1) return;
    await Promise.all([
      queryClient.invalidateQueries(pinned),
      queryClient.invalidateQueries(pages),
    ]);
  };

  const pin = createMutation(() => ({
    scope,
    onSettled,
    mutationFn: (input: { id: number }) =>
      trpc.admin.products.mutations.pin.mutate(input),
    onMutate: ({ id }) => {
      const row = findRow(id);
      return applyOptimistic({
        pinned: (rows) =>
          row
            ? [{ ...row, pinnedPosition: 0 }, ...rows.filter((r) => r.id !== id)]
            : rows,
        pages: (data) => mapRows(data, (rows) => rows.filter((r) => r.id !== id)),
      });
    },
    onSuccess: () => toast.success("Pinned to home"),
    onError: (_error, _input, context) => {
      rollback(context);
      toast.error("Couldn't pin the product");
    },
  }));

  const unpin = createMutation(() => ({
    scope,
    onSettled,
    mutationFn: (input: { id: number }) =>
      trpc.admin.products.mutations.unpin.mutate(input),
    onMutate: ({ id }) => {
      const row = findRow(id);
      return applyOptimistic({
        pinned: (rows) => rows.filter((r) => r.id !== id),
        pages: (data) => ({
          ...data,
          pages: data.pages.map((page, index) => ({
            ...page,
            data: [
              ...(index === 0 && row ? [{ ...row, pinnedPosition: null }] : []),
              ...page.data.filter((r) => r.id !== id),
            ],
          })),
        }),
      });
    },
    onSuccess: () => toast.success("Unpinned"),
    onError: (_error, _input, context) => {
      rollback(context);
      toast.error("Couldn't unpin the product");
    },
  }));

  const reorder = createMutation(() => ({
    scope,
    onSettled,
    mutationFn: (input: { ids: number[] }) =>
      trpc.admin.products.mutations.reorderPinned.mutate(input),
    onMutate: ({ ids }) =>
      applyOptimistic({
        pinned: (rows) => ids.flatMap((id) => rows.find((r) => r.id === id) ?? []),
      }),
    onError: (_error, _input, context) => {
      rollback(context);
      toast.error("Couldn't save the new order");
    },
  }));

  const reorderStore = createMutation(() => ({
    scope,
    onSettled,
    mutationFn: (input: { ids: number[] }) =>
      trpc.admin.products.mutations.reorderStore.mutate(input),
    onMutate: ({ ids }) =>
      applyOptimistic({
        pinned: (rows) => rows,
        pages: (data) => {
          const rows = data.pages.flatMap((page) => page.data);
          const byId = new Map(rows.map((row) => [row.id, row]));
          const listed = new Set(ids);
          const ordered = [
            ...[...listed].flatMap((id) => byId.get(id) ?? []),
            ...rows.filter((row) => !listed.has(row.id)),
          ];
          let offset = 0;
          return {
            ...data,
            pages: data.pages.map((page) => {
              const pageRows = ordered.slice(offset, offset + page.data.length);
              offset += page.data.length;
              return { ...page, data: pageRows };
            }),
          };
        },
      }),
    onError: (_error, _input, context) => {
      rollback(context);
      toast.error("Couldn't save the new order");
    },
  }));

  return {
    pin: (id: number) => pin.mutate({ id }),
    unpin: (id: number) => unpin.mutate({ id }),
    reorder: (ids: number[]) => reorder.mutate({ ids }),
    reorderStore: (ids: number[]) => reorderStore.mutate({ ids }),
  };
}
