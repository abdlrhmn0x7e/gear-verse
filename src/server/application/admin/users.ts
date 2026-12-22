import { isAPIError } from "better-auth/api";
import { data } from "#server/data-access/index.ts";
import { auth } from "#server/auth.ts";
import { paginate } from "../helpers/pagination";
import { AppError } from "#lib/errors/app-error.ts";
import { tryCatch } from "#lib/utils/try-catch.ts";
import { invalidateCache } from "#server/actions/cache.ts";
import {
  banDurations,
  type BanUserInput,
  type RenameUserInput,
  type SetUserRoleInput,
  type UserIdInput,
  type UsersGetManagePageInput,
  type UsersGetPageInput,
} from "#lib/schemas/contracts/index.ts";
import type { CreateUserInput } from "#lib/schemas/entities/users.ts";

/** The signed-in admin making the change, and their request's headers for better-auth. */
type Actor = { id: number; headers: Headers };

async function requireRegisteredUser(userId: number) {
  const user = await data.admin.users.queries.findRegisteredById(userId);
  if (!user) {
    throw new AppError("User not found", "NOT_FOUND");
  }
  return user;
}

/** better-auth rejects with an APIError; its message is meant for people. */
async function callAuth<T>(call: Promise<T>, fallback: string) {
  const { data: result, error } = await tryCatch(call);
  if (error) {
    throw isAPIError(error)
      ? new AppError(error.message || fallback, "BAD_REQUEST", undefined, error)
      : new AppError(fallback, "INTERNAL", undefined, error);
  }
  return result;
}

export const _users = {
  queries: {
    getPage: async (input: UsersGetPageInput) => {
      return paginate({
        input,
        getPage: data.admin.users.queries.getPage,
      });
    },

    getManagePage: async (input: UsersGetManagePageInput, actorId: number) => {
      const page = await paginate({
        input,
        getPage: data.admin.users.queries.getManagePage,
      });

      return {
        ...page,
        // The list offers no actions on the admin's own row.
        data: page.data.map((user) => ({
          ...user,
          isSelf: user.id === actorId,
        })),
      };
    },

    /** A user's most recent orders, newest first. */
    getOrders: async ({ userId }: UserIdInput) => {
      const { name, email } = await requireRegisteredUser(userId);
      const orders = await data.public.orders.queries.getPage({
        userId,
        pageSize: 20,
      });
      return { user: { name, email }, orders };
    },

    getCount: async () => {
      return data.admin.users.queries.getCount();
    },
  },

  mutations: {
    create: async (input: CreateUserInput) => {
      return data.admin.users.mutations.create(input);
    },

    /**
     * Names a guest checkout's account. Registered users own their names, and
     * the guest stays anonymous so signing up later still merges it.
     */
    rename: async ({ userId, name }: RenameUserInput) => {
      const user = await data.admin.users.queries.findById(userId);
      if (!user) {
        throw new AppError("User not found", "NOT_FOUND");
      }
      if (!user.isAnonymous) {
        throw new AppError(
          "Only guest customers can be renamed here",
          "BAD_REQUEST",
        );
      }

      const renamed = await data.admin.users.mutations.rename(userId, name);
      // the guest's reviews carry their name
      await invalidateCache("reviews");
      return renamed;
    },

    setRole: async ({ userId, role }: SetUserRoleInput, actor: Actor) => {
      if (userId === actor.id && role !== "admin") {
        throw new AppError(
          "You can't remove your own admin role",
          "BAD_REQUEST",
        );
      }
      await requireRegisteredUser(userId);

      await callAuth(
        auth.api.setRole({
          body: { userId: String(userId), role },
          headers: actor.headers,
        }),
        "Could not change the role",
      );

      return { id: userId, role };
    },

    /** Bans the user and signs them out everywhere. */
    ban: async ({ userId, reason, duration }: BanUserInput, actor: Actor) => {
      if (userId === actor.id) {
        throw new AppError("You can't ban yourself", "BAD_REQUEST");
      }
      await requireRegisteredUser(userId);

      // better-auth's banUser also deletes every session the user has.
      await callAuth(
        auth.api.banUser({
          body: {
            userId: String(userId),
            banReason: reason || undefined,
            banExpiresIn: banDurations[duration] ?? undefined,
          },
          headers: actor.headers,
        }),
        "Could not ban the user",
      );

      return { id: userId };
    },

    unban: async ({ userId }: UserIdInput, actor: Actor) => {
      await requireRegisteredUser(userId);

      await callAuth(
        auth.api.unbanUser({
          body: { userId: String(userId) },
          headers: actor.headers,
        }),
        "Could not unban the user",
      );

      return { id: userId };
    },
  },
};
