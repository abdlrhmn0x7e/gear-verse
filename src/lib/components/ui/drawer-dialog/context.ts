import { getContext, setContext } from "svelte";
import { MediaQuery } from "svelte/reactivity";

const KEY = Symbol("drawer-dialog");

/** One query per DrawerDialog, so its parts all switch together. Below md it is a drawer. */
export function setIsMobile() {
  // false on the server, as the legacy hook was, so server HTML renders the dialog
  const query = new MediaQuery("max-width: 767px", false);
  setContext(KEY, query);
  return query;
}

export function isMobile() {
  return getContext<MediaQuery>(KEY).current;
}
