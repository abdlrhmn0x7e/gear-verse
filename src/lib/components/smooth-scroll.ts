import { whenIdle } from "#lib/hooks/when-idle.ts";

/**
 * Eased mouse-wheel scrolling for the storefront, which CSS `scroll-behavior` can't give: it only smooths anchor and
 * scripted scrolls. Lenis loads once the page is idle, and only with a mouse or trackpad and no reduced-motion
 * preference, so phones keep their own scrolling and never download it. The page stays put while a drawer or dialog
 * locks it.
 */
export function startSmoothScroll() {
  if (
    !matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)")
      .matches
  ) {
    return;
  }
  whenIdle(async () => {
    const [{ default: Lenis }] = await Promise.all([
      import("lenis"),
      import("lenis/dist/lenis.css"),
    ]);
    new Lenis({
      autoRaf: true,
      // drawers and dialogs lock the page on <body>, which Lenis's own autoToggle doesn't watch
      prevent: () =>
        document.body.style.overflow === "hidden" ||
        document.body.hasAttribute("data-scroll-locked"),
      allowNestedScroll: true,
      anchors: true,
      stopInertiaOnNavigate: true,
    });
  });
}
