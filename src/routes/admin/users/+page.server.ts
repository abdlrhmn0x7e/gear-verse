import { app } from "#server/application/index.ts";
import { parseQuery } from "#lib/query-params.ts";
import { usersInput, usersQuery } from "./users.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ url, parent }) => {
  const input = usersInput(parseQuery(usersQuery, url.searchParams));
  const { user } = await parent();
  return {
    input,
    users: await app.admin.users.queries.getManagePage(input, Number(user.id)),
  };
};
