import { goto } from "$app/navigation";
import { page } from "$app/state";

/** The cart drawer is open while the URL has `?cart=true`, so the back button closes it and a link can open it. */
export function isCartOpen() {
  return page.url.searchParams.get("cart") === "true";
}

export function setCartOpen(open: boolean) {
  const url = new URL(page.url.href);
  if (open) url.searchParams.set("cart", "true");
  else url.searchParams.delete("cart");
  // shallow: the page's data doesn't depend on the drawer, so nothing reloads
  return goto(url, { shallow: true, reset: false });
}
