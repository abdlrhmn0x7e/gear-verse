import { AppError } from "#lib/errors/app-error.ts";
import type { Pagination } from "#lib/schemas/contracts/pagination.ts";
import { base64DecodeNumber, base64EncodeNumber } from "#lib/utils/base64.ts";
import { tryCatch } from "#lib/utils/try-catch.ts";

export async function paginate<
  T extends Record<string, unknown> & { id: number },
  J extends Pagination,
>({
  input,
  getPage,
}: {
  input: J;
  getPage: (
    input: { cursor: number | undefined } & Omit<J, "cursor">,
  ) => Promise<Array<T>>;
}) {
  const { cursor: encodedCursor, ...rest } = input;
  const cursor = encodedCursor ? base64DecodeNumber(encodedCursor) : undefined;

  const { data, error } = await tryCatch(
    getPage({
      cursor,
      ...rest,
    }),
  );

  if (error) {
    console.error("pagination error", error);
    throw new AppError("Failed to get page", "INTERNAL", undefined, error);
  }

  const hasNextPage = data.length > input.pageSize && !!data.pop();
  const lastItem = data[data.length - 1];
  if (!lastItem) {
    return { data: [] as T[], nextCursor: null };
  }

  const nextCursor = hasNextPage ? base64EncodeNumber(lastItem.id) : null;

  return {
    data,
    nextCursor,
  };
}
