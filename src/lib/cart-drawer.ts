import { goto } from "$app/navigation";
import { page } from "$app/state";

/** The cart drawer is open while the URL has `?cart=true`, so the back button closes it and a link can open it. */
export function isCartOpen() {
  // a shallow goto leaves page.url on the rendered page and puts the new one in page.shallow
  return (page.shallow?.url ?? page.url).searchParams.get("cart") === "true";
}

export function setCartOpen(open: boolean) {
  if (open === isCartOpen()) return Promise.resolve();
  // opened from this page: going back closes it, so the entry it pushed doesn't stay behind for back to reopen
  if (!open && (page.state as { cart?: boolean }).cart) {
    history.back();
    return Promise.resolve();
  }
  const url = new URL((page.shallow?.url ?? page.url).href);
  if (open) url.searchParams.set("cart", "true");
  else url.searchParams.delete("cart");
  // shallow: the page's data doesn't depend on the drawer, so nothing reloads. A drawer that came with the URL (a
  // shared link, a reload) closes in place, as there's no entry of ours to go back to.
  return goto(url, {
    shallow: true,
    replace: !open,
    state: open ? { cart: true } : {},
  });
}
