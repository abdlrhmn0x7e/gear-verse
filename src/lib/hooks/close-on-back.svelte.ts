import { goto } from "$app/navigation";
import { page } from "$app/state";

/**
 * An overlay the browser's back gesture closes, as a native sheet does. Opening pushes a history entry for the same
 * URL carrying `{ [key]: level }` in `page.state`, and the overlay reads how many levels are open from there, so back
 * closes the top one. Closing any other way goes back over the entries it pushed. A link followed from inside leaves
 * them, so back from the next page shows the overlay again, as it was left.
 */
export function closeOnBack(key: string) {
  const depth = $derived(
    (page.state as Record<string, number | undefined>)[key] ?? 0,
  );

  return {
    /** how many levels are open: 0 for none, 2 for a sheet stacked on the first */
    get depth() {
      return depth;
    },
    /** opens the next level, one history entry for each */
    open() {
      void goto(page.url.href, {
        shallow: true,
        state: { ...page.state, [key]: depth + 1 },
      });
    },
    close(level = 0) {
      if (level < depth) history.go(level - depth);
    },
  };
}
