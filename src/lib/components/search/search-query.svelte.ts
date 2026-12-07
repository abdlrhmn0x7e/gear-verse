import { createQuery, keepPreviousData } from "@tanstack/svelte-query";
import { debounced } from "#lib/hooks/debounced.svelte.ts";
import { getLocale } from "#lib/i18n/navigation.ts";
import { trpc } from "#lib/trpc.ts";

/** The first four products whose title matches what's typed, half a second after typing stops. */
export function searchProducts(search: () => string, enabled = () => true) {
  const title = debounced(search);
  const locale = getLocale();
  const query = createQuery(() => {
    const input = { pageSize: 4, filters: { title: title.current }, locale };
    return {
      queryKey: ["public", "products", "getPage", input],
      queryFn: () => trpc.public.products.queries.getPage.query(input),
      placeholderData: keepPreviousData,
      enabled: enabled(),
    };
  });
  return {
    query,
    get title() {
      return title.current;
    },
  };
}
