/**
 * Runs `task` once the page has loaded and the main thread is idle, for work nobody waits on at first paint: the session,
 * smooth scrolling, error reporting. Safari has no requestIdleCallback, so it gets a short timeout instead.
 */
export function whenIdle(task: () => void) {
  const schedule = () =>
    "requestIdleCallback" in window
      ? requestIdleCallback(() => task(), { timeout: 2000 })
      : setTimeout(task, 200);
  if (document.readyState === "complete") schedule();
  else addEventListener("load", schedule, { once: true });
}
