/** `get()` as it was `delay` ms after it last changed, for a search field that shouldn't query on every key. */
export function debounced<T>(get: () => T, delay = 500) {
  let value = $state(get());

  $effect(() => {
    const next = get();
    const timeout = setTimeout(() => (value = next), delay);
    return () => clearTimeout(timeout);
  });

  return {
    get current() {
      return value;
    },
  };
}
