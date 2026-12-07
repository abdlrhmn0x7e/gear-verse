import type { HandleClientError } from "@sveltejs/kit/hooks";
import { PUBLIC_SENTRY_DSN } from "$app/env/public";
import { whenIdle } from "#lib/hooks/when-idle.ts";

/**
 * Browser error reporting. The SDK loads once the page is idle, so it costs nothing on first load, and not at all
 * without a DSN. An error before then waits for it.
 */
let sentry: Promise<typeof import("@sentry/sveltekit")> | undefined;

function loadSentry() {
  sentry ??= import("@sentry/sveltekit").then((Sentry) => {
    Sentry.init({ dsn: PUBLIC_SENTRY_DSN });
    return Sentry;
  });
  return sentry;
}

if (PUBLIC_SENTRY_DSN) whenIdle(loadSentry);

export const handleError: HandleClientError = ({ error }) => {
  if (PUBLIC_SENTRY_DSN) {
    void loadSentry().then((Sentry) => Sentry.captureException(error));
  }
};
