import { data } from "#server/data-access/index.ts";

export const _sitemap = {
  queries: {
    findEntries: async () => {
      return data.public.sitemap.queries.findEntries();
    },
  },
};
