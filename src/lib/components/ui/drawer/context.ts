import { getContext, hasContext, setContext } from "svelte";

export type SwipeDirection = "down" | "up" | "left" | "right";

type DrawerContext = {
  readonly swipeDirection: SwipeDirection;
  /** The sheet, once it is on the page. */
  content?: HTMLElement;
};

const KEY = Symbol("drawer");

export const setDrawer = (drawer: DrawerContext) => setContext(KEY, drawer);

/** The drawer around this component, if any. Whatever opens inside one opens as a drawer stacked over it. */
export const getDrawer = () =>
  hasContext(KEY) ? getContext<DrawerContext>(KEY) : undefined;
