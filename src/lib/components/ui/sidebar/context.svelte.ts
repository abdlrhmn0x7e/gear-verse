import { getContext, setContext } from "svelte";
import { MediaQuery } from "svelte/reactivity";

export const SIDEBAR_WIDTH = "254px";
export const SIDEBAR_WIDTH_MOBILE = "18rem";
export const SIDEBAR_WIDTH_ICON = "3rem";

const KEY = Symbol("sidebar");

/** The sidebar's open state, read and changed by every part under `Sidebar.Provider`. */
export class SidebarState {
  openMobile = $state(false);
  readonly #isMobile = new MediaQuery("max-width: 767px");

  constructor(
    readonly getOpen: () => boolean,
    readonly setOpen: (open: boolean) => void,
  ) {}

  get open() {
    return this.getOpen();
  }

  get state() {
    return this.open ? "expanded" : "collapsed";
  }

  get isMobile() {
    return this.#isMobile.current;
  }

  setOpenMobile = (open: boolean) => {
    this.openMobile = open;
  };

  toggle = () => {
    if (this.isMobile) this.openMobile = !this.openMobile;
    else this.setOpen(!this.open);
  };

  /**
   * Cmd+B on a Mac, Ctrl+B elsewhere, toggles the sidebar from anywhere on the page. Rich text editors claim the
   * same keys for bold, so a keystroke they handled, or one typed into editable content, is left to them.
   */
  handleShortcut = (event: KeyboardEvent) => {
    if (
      event.key.toLowerCase() !== "b" ||
      !(event.metaKey || event.ctrlKey) ||
      event.altKey ||
      event.shiftKey ||
      event.defaultPrevented ||
      (event.target instanceof HTMLElement && event.target.isContentEditable)
    ) {
      return;
    }
    event.preventDefault();
    this.toggle();
  };
}

export function setSidebar(state: SidebarState) {
  return setContext(KEY, state);
}

export function useSidebar(): SidebarState {
  const state = getContext<SidebarState | undefined>(KEY);
  if (!state)
    throw new Error("useSidebar must be used within a Sidebar.Provider");
  return state;
}
