import { error } from "@sveltejs/kit";

// URLs no storefront page matches get the storefront's 404, inside its layout with the navbar
export const load = () => error(404);
