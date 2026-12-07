import { MediaQuery } from "svelte/reactivity";

/**
 * Below 768px, where sheets come up from the bottom. False on the server, so server HTML is the desktop one; read it in
 * parts that mount in the browser. `isMobile().current` follows the window as it resizes.
 */
export function isMobile() {
  return new MediaQuery("max-width: 767px", false);
}
