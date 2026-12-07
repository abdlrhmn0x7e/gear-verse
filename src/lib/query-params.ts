/**
 * Parsers for typed URL query params, shared by `queryState` in the browser and load functions on the server. This
 * file imports nothing from SvelteKit, so a load can use it. See "Admin" in AGENTS.md.
 */
export interface Parser<T, V = T | null> {
  parse: (raw: string) => T | null;
  serialize: (value: T) => string;
  /** The value when the param is missing or doesn't parse. */
  fallback: V;
  default: (value: T) => Parser<T, T>;
}

function parser<T>(
  parse: (raw: string) => T | null,
  serialize: (value: T) => string = String,
): Parser<T> {
  const make = <V>(fallback: V): Parser<T, V> => ({
    parse,
    serialize,
    fallback,
    default: (value) => make(value),
  });
  return make(null);
}

export const string = parser((raw) => raw);

export const integer = parser((raw) => {
  const value = Number(raw);
  return Number.isSafeInteger(value) ? value : null;
});

export const number = parser((raw) => {
  const value = Number(raw);
  return raw !== "" && Number.isFinite(value) ? value : null;
});

export const boolean = parser((raw) =>
  raw === "true" ? true : raw === "false" ? false : null,
);

/** One of a fixed set of strings. */
export function oneOf<const T extends string>(values: readonly T[]) {
  return parser((raw) => (values.includes(raw as T) ? (raw as T) : null));
}

/** Items joined by a comma in one param (nuqs' format, so old links still parse); bad items are dropped. */
export function arrayOf<T>(item: Parser<T, unknown>, separator = ",") {
  return parser<T[]>(
    (raw) => {
      const values = raw
        .split(separator)
        .map(item.parse)
        .filter((value): value is T => value !== null);
      return values.length > 0 ? values : null;
    },
    (values) => values.map(item.serialize).join(separator),
  );
}

/** A sort on one of a fixed set of keys, as "name.asc" or "name.desc"; TanStack Table's sorting entry. */
export function sortBy<const T extends string>(ids: readonly T[]) {
  return parser<{ id: T; desc: boolean }>(
    (raw) => {
      const [id, direction] = raw.split(".");
      if (!ids.includes(id as T)) return null;
      if (direction !== "asc" && direction !== "desc") return null;
      return { id: id as T, desc: direction === "desc" };
    },
    ({ id, desc }) => `${id}.${desc ? "desc" : "asc"}`,
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Schema = Record<string, Parser<any, any>>;

export type QueryValues<S extends Schema> = {
  [K in keyof S]: S[K]["fallback"];
};

/** Reads the schema's values from a query; for load functions and anything else that has a URL. */
export function parseQuery<S extends Schema>(
  schema: S,
  searchParams: { get: (name: string) => string | null },
): QueryValues<S> {
  const values: Record<string, unknown> = {};
  for (const [key, { parse, fallback }] of Object.entries(schema)) {
    const raw = searchParams.get(key);
    values[key] = (raw === null ? null : parse(raw)) ?? fallback;
  }
  return values as QueryValues<S>;
}

/** Writes a patch into a query; `null` and default values leave their param out. */
export function writeQuery(
  schema: Schema,
  searchParams: URLSearchParams,
  patch: Record<string, unknown>,
) {
  for (const [key, value] of Object.entries(patch)) {
    const { serialize, fallback } = schema[key]!;
    const raw =
      value === null || value === undefined ? "" : serialize(value);
    // an empty array and the default both leave the param out; set keeps a changed param in its place, as nuqs did
    if (raw === "" || (fallback !== null && raw === serialize(fallback)))
      searchParams.delete(key);
    else searchParams.set(key, raw);
  }
}
