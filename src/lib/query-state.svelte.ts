/**
 * Typed state in the URL's query, the nuqs of this app. A schema maps each param to a parser; a value equal to its
 * default stays out of the URL. Reads follow the visible URL, shallow entries included, so Back and Forward restore
 * them. See "Admin" in AGENTS.md.
 *
 * ```ts
 * const schema = { q: string.default(""), page: integer.default(1), tags: arrayOf(integer) };
 * const params = queryState(schema);
 * params.q;                                          // reactive
 * params.set({ q: "iem", page: null }, { debounce: 300 });
 * parseQuery(schema, url.searchParams);              // the same values in a load function
 * ```
 */
import { goto } from "$app/navigation";
import { page } from "$app/state";
import {
  parseQuery,
  writeQuery,
  type QueryValues,
  type Schema,
} from "./query-params.ts";

export * from "./query-params.ts";

export type SetOptions = {
  /**
   * `true` (the default) updates the URL without running load functions. `false` navigates, for params a load
   * reads. A batch with any reloading update navigates.
   */
  shallow?: boolean;
  /** Replace the history entry instead of adding one. */
  replace?: boolean;
  /** Wait this many ms after the last change before writing the URL, for text typed into a search. */
  debounce?: number;
};

/** Some of the values; `null` returns one to its default. */
export type QueryPatch<S extends Schema> = {
  [K in keyof S]?: QueryValues<S>[K] | null;
};

export type QueryState<S extends Schema> = QueryValues<S> & {
  /** Changes some values. Resolves once the URL is written. */
  set: (patch: QueryPatch<S>, options?: SetOptions) => Promise<void>;
  /** The current URL with a patch applied, for links. */
  href: (patch: QueryPatch<S>) => string;
};

/**
 * The schema's values from the URL, with a setter. Changes show at once and reach the URL together after a microtask
 * (or the debounce), so several `set` calls in one handler make one history entry.
 */
export function queryState<S extends Schema>(
  schema: S,
  defaults: Omit<SetOptions, "debounce"> = {},
): QueryState<S> {
  // what the user sees: a shallow entry's URL, else the rendered page's
  const url = $derived(page.shallow?.url ?? page.url);
  // changes not yet in the URL, shown in the meantime
  let pending = $state<Record<string, unknown>>({});
  const values = $derived({
    ...parseQuery(schema, url.searchParams),
    ...pending,
  });

  let batch: Required<Omit<SetOptions, "debounce">> | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let waiting: { resolve: () => void; reject: (error: unknown) => void }[] = [];

  function withPatch(patch: Record<string, unknown>) {
    const next = new URL(url.href);
    writeQuery(schema, next.searchParams, patch);
    // commas stay literal, as nuqs wrote them: "brands=simgot,kiwi-ears"
    next.search = next.search.replaceAll("%2C", ",");
    return next;
  }

  async function flush() {
    if (!batch) return;
    const { shallow, replace } = batch;
    const sent = pending;
    batch = null;
    const next = withPatch(sent);
    if (next.href !== url.href) {
      // reset: false keeps scroll and focus, so a search box keeps its caret; a replaced entry keeps its state, so a
      // sheet open over the page stays open
      await goto(next.href, {
        shallow,
        replace,
        reset: false,
        state: replace ? page.state : undefined,
      });
    }
    // later changes stay pending until their own write
    if (pending === sent) pending = {};
  }

  const state = {
    set(patch: Record<string, unknown>, options: SetOptions = {}) {
      pending = { ...pending, ...patch };
      const shallow = options.shallow ?? defaults.shallow ?? true;
      batch = {
        shallow: (batch?.shallow ?? true) && shallow,
        replace: options.replace ?? defaults.replace ?? false,
      };
      clearTimeout(timer);
      const written = new Promise<void>((resolve, reject) =>
        waiting.push({ resolve, reject }),
      );
      // one write settles every set it carries, a cancelled debounce's included
      const run = () => {
        const settle = waiting;
        waiting = [];
        flush().then(
          () => settle.forEach((w) => w.resolve()),
          (error: unknown) => settle.forEach((w) => w.reject(error)),
        );
      };
      if (options.debounce) timer = setTimeout(run, options.debounce);
      else queueMicrotask(run);
      return written;
    },
    href: (patch: Record<string, unknown>) => {
      const next = withPatch({ ...pending, ...patch });
      return next.pathname + next.search + next.hash;
    },
  };

  for (const key of Object.keys(schema)) {
    Object.defineProperty(state, key, {
      get: () => values[key],
      enumerable: true,
    });
  }

  return state as unknown as QueryState<S>;
}
