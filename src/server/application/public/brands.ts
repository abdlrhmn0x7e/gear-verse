import type { BrandsFindAllInput } from "#lib/schemas/contracts/public/brands.ts";
import { data } from "#server/data-access/index.ts";

export const _brands = {
  queries: {
    findAll: async (input?: BrandsFindAllInput) => {
      return data.public.brands.queries.findAll(input?.filters);
    },
  },
};
