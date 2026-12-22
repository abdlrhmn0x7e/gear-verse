import { error } from "@sveltejs/kit";
import { dev } from "$app/env";
import { getRequestEvent } from "$app/server";
import { PUBLIC_APP_URL } from "$app/env/public";
import {
  BETTER_AUTH_SECRET,
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET,
} from "$app/env/private";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "#server/db/index.ts";
import * as schema from "#server/db/schema/index.ts";
import { admin, anonymous, jwt } from "better-auth/plugins";
import { mcp } from "@better-auth/mcp";
import { cimd } from "@better-auth/cimd";
import { sveltekitCookies } from "better-auth/svelte-kit";
import { data } from "./data-access";
import { invalidateCache } from "./actions/cache";
import { publicFetch } from "./public-fetch";
import { perRequest } from "./request";

/** The MCP endpoint admins paste into ChatGPT or Claude; access tokens are issued for this audience only. */
export const mcpResource = `${PUBLIC_APP_URL}/api/mcp`;

export function isActiveAdmin(user: Record<string, unknown>) {
  return user.role === "admin" && user.banned !== true;
}

function createAuth() {
  return betterAuth({
    baseURL: PUBLIC_APP_URL,
    secret: BETTER_AUTH_SECRET,
    // the jwt plugin's /token hands out a JWT for any session cookie; OAuth clients get theirs from /oauth2/token
    disabledPaths: ["/token"],
    database: drizzleAdapter(db, {
      provider: "pg",
      schema,
    }),

    socialProviders: {
      google: {
        clientId: GOOGLE_CLIENT_ID,
        clientSecret: GOOGLE_CLIENT_SECRET,
      },
    },

    onAPIError: {
      throw: false,
      errorURL: "/",
    },

    user: {
      modelName: "users",
    },
    session: {
      modelName: "sessions",
      cookieCache: {
        enabled: true,
        maxAge: 5 * 60,
      },
    },
    account: {
      modelName: "accounts",
    },
    verification: {
      modelName: "verifications",
    },

    databaseHooks: {
      user: {
        create: {
          // the landing page lists the latest customers, so a real sign up
          // (not an anonymous visitor) has to show up there
          after: async (user) => {
            if (user.isAnonymous !== true) {
              await invalidateCache("customer-summary");
            }
          },
        },
      },
    },

    advanced: {
      // Cloudflare sends the visitor's IP only in cf-connecting-ip; without it every visitor shares one rate-limit bucket
      ipAddress: {
        ipAddressHeaders: ["cf-connecting-ip", "x-forwarded-for"],
      },
      database: {
        generateId: false,
        useNumberId: true,
      },
    },

    plugins: [
      admin({
        schema: {
          user: {
            fields: {
              banExpires: "banExpiresAt",
            },
          },
        },
      }),
      anonymous({
        onLinkAccount: async ({ anonymousUser, newUser }) => {
          const parsedAnonymousUserId = Number(anonymousUser.user.id);
          const parsedNewUserId = Number(newUser.user.id);

          // merge the guest cart, reviews, addresses and orders into the
          // account, then delete the anonymous user
          await data.public.users.mutations.mergeAnonymous(
            parsedAnonymousUserId,
            parsedNewUserId,
          );
          // the guest's reviews now carry the account's name
          await invalidateCache("reviews");
        },

        disableDeleteAnonymousUser: true,
      }),
      // otherwise every session check signs a JWT nobody reads, a JWKS query on each page view
      jwt({ disableSettingJwtHeader: true }),
      mcp({
        resource: mcpResource,
        scopes: ["openid", "profile", "email", "offline_access", "catalog"],
        // no client_credentials: every token acts for a signed in admin
        grantTypes: ["authorization_code", "refresh_token"],
        accessTokenExpiresIn: 15 * 60,
        // for clients without Client ID Metadata Documents; native ones (localhost callbacks) are inferred
        allowDynamicClientRegistration: true,
        allowUnauthenticatedClientRegistration: true,
        clientRegistrationDefaultApplicationType: "infer",
        loginPage: "/connect/sign-in",
        consentPage: "/connect/consent",
        schema: {
          oauthClient: { modelName: "oauthClients" },
          oauthResource: { modelName: "oauthResources" },
          oauthClientResource: { modelName: "oauthClientResources" },
          oauthRefreshToken: { modelName: "oauthRefreshTokens" },
          oauthAccessToken: { modelName: "oauthAccessTokens" },
          oauthConsent: { modelName: "oauthConsents" },
          oauthClientAssertion: { modelName: "oauthClientAssertions" },
        },
        // guests browse with anonymous sessions, which have to sign in for real
        selectAccount: {
          shouldRedirect: ({ user }) => user.isAnonymous === true,
        },
        postLogin: {
          page: "/connect/denied",
          shouldRedirect: ({ user }) => !isActiveAdmin(user),
          consentReferenceId: () => undefined,
        },
      }),
      cimd({
        fetchClientMetadataResource: publicFetch,
        metadataProfile: "mcp-2026-07-28",
      }),
      // last, so cookies set by the other plugins' after hooks reach SvelteKit's cookies
      sveltekitCookies(getRequestEvent),
    ],
  });
}

type Auth = ReturnType<typeof createAuth>;

// betterAuth() creates its $context promise at call time. On Cloudflare Workers, a module-level promise created during
// one request (e.g. a prefetch that ends before $context settles) is dropped when that request ends, breaking every
// later auth call on that isolate. One instance per request (matching src/server/db/index.ts) keeps every auth promise
// inside the request that awaits it; Node (vite dev) keeps one shared instance.
const isWorker = globalThis.navigator?.userAgent === "Cloudflare-Workers";
let shared: Auth | undefined;
const requestAuth = isWorker
  ? perRequest(createAuth)
  : () => (shared ??= createAuth());

// callers like toSvelteKitHandler(auth) read auth.handler before any request context exists
const deferredHandler: Auth["handler"] = (request) =>
  requestAuth().handler(request);

// callers keep importing `auth`; every property read resolves to the current request's instance
export const auth = new Proxy({} as Auth, {
  get: (_, prop): unknown => {
    if (prop === "handler" || prop === "fetch") return deferredHandler;
    return Reflect.get(requestAuth(), prop);
  },
  has: (_, prop) => {
    if (prop === "handler" || prop === "fetch") return true;
    return Reflect.has(requestAuth(), prop);
  },
});

export async function getSession() {
  // `DEV_ADMIN_EMAIL=you@example.com bun run dev` signs every request in as that user, so the admin can be worked on
  // without Google sign-in. `dev` is false in every build, so this never reaches a deploy.
  if (dev && process.env.DEV_ADMIN_EMAIL) {
    const user = await db.query.users.findFirst({
      where: (users, { eq }) => eq(users.email, process.env.DEV_ADMIN_EMAIL!),
    });
    if (!user) throw new Error("DEV_ADMIN_EMAIL matches no user");
    const now = new Date();
    return {
      user,
      session: {
        id: "dev",
        token: "dev",
        userId: user.id,
        createdAt: now,
        updatedAt: now,
        expiresAt: new Date(now.getTime() + 60 * 60 * 1000),
      },
    } as unknown as Awaited<ReturnType<typeof auth.api.getSession>>;
  }
  return auth.api.getSession({ headers: getRequestEvent().request.headers });
}

export async function requireAuth() {
  const session = await getSession();

  if (!session) {
    error(404);
  }
}

export async function requireAdmin() {
  const session = await getSession();

  if (session?.user.role !== "admin") {
    error(404);
  }
}
