import { getContext, setContext } from "svelte";
import { MediaQuery } from "svelte/reactivity";
import { getDrawer } from "#lib/components/ui/drawer/context.ts";

type Mode = { readonly current: boolean };

const KEY = Symbol("drawer-dialog");

/** One answer per DrawerDialog, so its parts all switch together. A drawer below md, and anywhere inside another drawer. */
export function setIsDrawer() {
  const nested = !!getDrawer();
  // false on the server, as the legacy hook was, so server HTML renders the dialog
  const query = new MediaQuery("max-width: 767px", false);
  return setContext<Mode>(KEY, {
    get current() {
      return nested || query.current;
    },
  });
}

export function isDrawer() {
  return getContext<Mode>(KEY).current;
}
