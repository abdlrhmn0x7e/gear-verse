/** For a dialog's or drawer's onInteractOutside: closing a toast that sits over the layer shouldn't close the layer. */
export function isToastInteraction(event: { target: EventTarget | null }) {
  return (
    event.target instanceof Element &&
    event.target.closest("[data-slot=toast-region]") !== null
  );
}
