import type { Attachment } from "svelte/attachments";

/** Calls `load` each time the element scrolls into view, for the sentinel at the end of a paged list. */
export function onVisible(load: () => void): Attachment<HTMLElement> {
  return (element) => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) load();
    });
    observer.observe(element);
    return () => observer.disconnect();
  };
}
