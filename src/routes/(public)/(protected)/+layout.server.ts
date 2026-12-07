import type { LayoutServerLoad } from "./$types";

// each page here renders one customer's cart or orders, so no cache may keep it; production sends the same
export const load: LayoutServerLoad = ({ setHeaders }) => {
  setHeaders({
    "cache-control": "private, no-cache, no-store, max-age=0, must-revalidate",
  });
};
