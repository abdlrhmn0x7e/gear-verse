import { AppError } from "#lib/errors/app-error.ts";
import type { CreateAttributeValueInput } from "#lib/schemas/entities/attribute-value.ts";
import { generateSlug } from "#lib/utils/slugs.ts";
import { tryCatch } from "#lib/utils/try-catch.ts";
import { invalidateAttributes } from "#server/actions/cache.ts";
import { data } from "#server/data-access/index.ts";

export const _attributeValues = {
  queries: {
    async findAll(attributeId: number) {
      const { data: values, error } = await tryCatch(
        data.admin.attributeValues.queries.findAll(attributeId),
      );

      if (error) {
        throw new AppError("Failed to fetch attribute values", "INTERNAL", {
          cause: error,
        });
      }

      return values;
    },
  },

  mutations: {
    async create(input: CreateAttributeValueInput) {
      const { data: value, error } = await tryCatch(
        data.admin.attributeValues.mutations.create({
          ...input,
          slug: generateSlug(input.value),
        }),
      );

      if (error) {
        throw new AppError("Failed to create attribute value", "INTERNAL", {
          cause: error,
        });
      }

      await invalidateAttributes();
      return value;
    },

    async delete(id: number) {
      const { data: value, error } = await tryCatch(
        data.admin.attributeValues.mutations.delete(id),
      );

      if (error) {
        throw new AppError("Failed to delete attribute value", "INTERNAL", {
          cause: error,
        });
      }

      await invalidateAttributes();
      return value;
    },
  },
};
