<script lang="ts">
  import LanguagesIcon from "~icons/lucide/languages";
  import TagIcon from "~icons/lucide/tag";
  import TargetIcon from "~icons/lucide/target";
  import { createQuery, useQueryClient } from "@tanstack/svelte-query";
  import { productsQuery } from "#lib/admin/list-queries.ts";
  import { flatCategories } from "#lib/admin/products/flat-categories.ts";
  import { arabicStatuses, type ArabicStatus } from "#lib/arabic.ts";
  import SearchInput from "#lib/components/admin/search-input.svelte";
  import {
    Filters,
    type Filter,
    type FilterField,
    type FilterOption,
  } from "#lib/components/filters/index.ts";
  import { iconsMap } from "#lib/icons-map.ts";
  import type { QueryState } from "#lib/query-state.svelte.ts";
  import { trpc } from "#lib/trpc.ts";

  /** Title search plus brand, category and Arabic chips, all held in the products search params. */
  let { params }: { params: QueryState<typeof productsQuery> } = $props();

  const queryClient = useQueryClient();
  const BRANDS_PAGE_SIZE = 20;
  const arabicLabels: Record<ArabicStatus, string> = {
    missing: "Missing",
    draft: "Draft",
    reviewed: "Reviewed",
  };

  const categories = createQuery(() => ({
    queryKey: ["admin", "categories", "findAll"],
    queryFn: () => trpc.admin.categories.queries.findAll.query(),
  }));

  // brands come a page at a time, so the list loads more as it scrolls and a search narrows each page as it arrives
  const brandPage = (cursor?: string) =>
    queryClient.fetchQuery({
      queryKey: [
        "admin",
        "brands",
        "getPage",
        { pageSize: BRANDS_PAGE_SIZE, cursor },
      ],
      queryFn: () =>
        trpc.admin.brands.queries.getPage.query({
          pageSize: BRANDS_PAGE_SIZE,
          cursor,
        }),
    });
  const brandOption = (brand: { id: number; name: string }) => ({
    value: brand.id.toString(),
    label: brand.name,
  });

  const fields = $derived<FilterField[]>([
    {
      id: "brands",
      label: "Brand",
      icon: TargetIcon,
      placeholder: "Search brands...",
      loadOptions: async (query, { cursor }) => {
        const page = await brandPage(cursor);
        const needle = query.trim().toLowerCase();
        return {
          items: page.data
            .filter((brand) => brand.name.toLowerCase().includes(needle))
            .map(brandOption),
          nextCursor: page.nextCursor ?? undefined,
        };
      },
      // a chip restored from the URL knows only ids: walk the pages until every picked brand has a name
      resolveValues: async (values) => {
        const wanted = new Set(values);
        const found: FilterOption[] = [];
        let cursor: string | undefined;
        do {
          const page = await brandPage(cursor);
          for (const brand of page.data) {
            if (wanted.delete(brand.id.toString()))
              found.push(brandOption(brand));
          }
          cursor = page.nextCursor ?? undefined;
        } while (cursor && wanted.size > 0);
        return found;
      },
    },
    {
      id: "categories",
      label: "Category",
      icon: TagIcon,
      placeholder: "Search categories...",
      options: flatCategories(categories.data ?? []).map((category) => {
        const parents = category.path.slice(0, -1).map((step) => step.name);
        return {
          value: category.id.toString(),
          label: category.name,
          icon: iconsMap.get(category.icon),
          description: parents.length ? parents.join(" › ") : undefined,
          keywords: parents,
        };
      }),
    },
    {
      id: "arabic",
      label: "Arabic",
      icon: LanguagesIcon,
      options: arabicStatuses.map((status) => ({
        value: status,
        label: arabicLabels[status],
      })),
    },
  ]);

  const value = $derived<Filter[]>(
    [
      { field: "brands", values: params.brands?.map(String) ?? [] },
      { field: "categories", values: params.categories?.map(String) ?? [] },
      { field: "arabic", values: params.arabic ?? [] },
    ].filter((filter) => filter.values.length > 0),
  );

  function ids(filters: Filter[], field: string) {
    const picked = (filters.find((f) => f.field === field)?.values ?? [])
      .map(Number)
      .filter(Number.isInteger);
    return picked.length > 0 ? picked : null;
  }

  function onChange(next: Filter[]) {
    const arabic = arabicStatuses.filter((status) =>
      next.find((f) => f.field === "arabic")?.values.includes(status),
    );
    void params.set(
      {
        brands: ids(next, "brands"),
        categories: ids(next, "categories"),
        arabic: arabic.length > 0 ? arabic : null,
      },
      { debounce: 500, replace: true },
    );
  }

  // the box shows each keystroke and the URL follows once typing pauses
  let search = $derived(params.title ?? "");
</script>

<SearchInput
  bind:value={search}
  oninput={() =>
    params.set({ title: search || null }, { debounce: 500, replace: true })}
  placeholder="Search by title"
  aria-label="Search products"
  class="w-full sm:w-72"
/>
<!-- takes the rest of the row so Clear sits on its far edge; a chip reads as one phrase, so it wraps as a whole -->
<Filters
  {fields}
  {value}
  {onChange}
  showClear
  class="min-w-0 flex-1 [&_[data-slot=filter-chip]]:whitespace-nowrap"
/>
