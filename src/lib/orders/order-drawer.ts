import { goto } from "$app/navigation";
import { page } from "$app/state";

// a shallow goto leaves page.url on the rendered page and puts the new one in page.shallow
const visibleUrl = () => page.shallow?.url ?? page.url;

/** The open order in `?orderId`, read as nuqs' parseAsInteger did, so links made for the Next.js app keep working. */
export function openOrderId() {
  const id = Number.parseInt(visibleUrl().searchParams.get("orderId") ?? "");
  return Number.isNaN(id) ? null : id;
}

function withOrderId(id: number | null) {
  const url = new URL(visibleUrl().href);
  if (id === null) url.searchParams.delete("orderId");
  else url.searchParams.set("orderId", String(id));
  return url;
}

/** Opening pushes a history entry, so the back gesture closes the drawer instead of leaving the page. */
export function openOrder(id: number) {
  return goto(withOrderId(id), { shallow: true, state: { order: true } });
}

/**
 * Closing goes back over the entry opening pushed. An order opened straight from a link (the success page's "Track
 * your order") has no entry of ours, so closing clears the param in place.
 */
export function closeOrder() {
  if ((page.state as { order?: boolean }).order) {
    history.back();
    return Promise.resolve();
  }
  return goto(withOrderId(null), { shallow: true, replace: true });
}
