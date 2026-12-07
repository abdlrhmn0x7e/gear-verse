import { error } from "@sveltejs/kit";
import type { PageServerLoad } from "./$types";

// an admin URL with no page renders the admin's 404 inside the shell
export const load: PageServerLoad = () => error(404);
