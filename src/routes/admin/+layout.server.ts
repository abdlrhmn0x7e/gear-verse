import { error } from "@sveltejs/kit";
import { getSession } from "#server/auth.ts";
import type { LayoutServerLoad } from "./$types";

// the guard in hooks.server.ts already turned away everyone but admins; this hands the admin to the account menu
export const load: LayoutServerLoad = async () => {
  const session = await getSession();
  if (session?.user.role !== "admin") error(404);
  const { id, name, email, image } = session.user;
  return { user: { id, name, email, image: image ?? null } };
};
