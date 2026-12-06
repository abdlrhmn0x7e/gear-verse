import { createAuthClient } from "better-auth/svelte";
import { adminClient, anonymousClient } from "better-auth/client/plugins";
import { PUBLIC_APP_URL } from "$app/env/public";

export const authClient = createAuthClient({
  baseURL: PUBLIC_APP_URL,
  plugins: [adminClient(), anonymousClient()],
});

export type User = (typeof authClient.$Infer.Session)["user"];
