import type { CreateAddressInput } from "#lib/schemas/entities/index.ts";
import { data } from "#server/data-access/index.ts";

export const _addresses = {
  queries: {
    findByUserId: async ({ userId }: { userId: number }) => {
      return data.admin.addresses.queries.findByUserId({ userId });
    },
  },

  mutations: {
    create: async (input: CreateAddressInput & { userId: number }) => {
      return data.admin.addresses.mutations.create(input);
    },
  },
};
