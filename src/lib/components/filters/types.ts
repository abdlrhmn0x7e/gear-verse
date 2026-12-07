import type { Component } from "svelte";

export type FilterOption = {
  value: string;
  label: string;
  icon?: Component;
  /** A second, quieter line, such as a category's parents. */
  description?: string;
  /** More words the search matches. */
  keywords?: string[];
};

export type FilterOptionsPage = {
  items: FilterOption[];
  /** Passed back to load the next page; none when this was the last. */
  nextCursor?: string;
};

/**
 * A field the row can filter on. A row of the list stays when its value is any of the picked options, the one condition
 * the admin's lists support. Give `options`, or `loadOptions` for a list that comes a page at a time.
 */
export type FilterField = {
  id: string;
  label: string;
  icon?: Component;
  /** The value list's search prompt. */
  placeholder?: string;
  options?: FilterOption[];
  /** One page of options matching `query`. The row asks for the next page as the list scrolls. */
  loadOptions?: (
    query: string,
    page: { cursor?: string },
  ) => Promise<FilterOptionsPage>;
  /** Labels for values restored from the URL that `loadOptions` hasn't returned yet. */
  resolveValues?: (values: string[]) => Promise<FilterOption[]>;
};

/** One field's picked values, as the URL holds them. */
export type Filter = { field: string; values: string[] };
