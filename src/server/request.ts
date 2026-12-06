import { getRequestEvent } from "$app/server";

/**
 * A value created on first use in a request and shared by every later use in that request. Keyed by `locals`: hooks
 * like Paraglide's pass a copy of the event on, but every copy shares the request's one `locals` object.
 */
export function perRequest<T>(create: () => T): () => T {
  const values = new WeakMap<object, T>();
  return () => {
    const { locals } = getRequestEvent();
    if (!values.has(locals)) values.set(locals, create());
    return values.get(locals) as T;
  };
}
