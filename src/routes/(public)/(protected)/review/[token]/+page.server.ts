import { error, fail } from "@sveltejs/kit";
import { isAppError } from "#lib/errors/app-error.ts";
import { REVIEW_LIMITS } from "#lib/reviews/review.ts";
import { submitReviewInputSchema } from "#lib/schemas/entities/reviews.ts";
import { getStoreSettings } from "#lib/store-settings.ts";
import { app } from "#server/application/index.ts";
import { ratelimit } from "#server/ratelimit.ts";
import type { Actions, PageServerLoad } from "./$types";

/** Every photo at its limit, and room for the text around them. */
const MAX_BODY_BYTES =
  REVIEW_LIMITS.photos * REVIEW_LIMITS.photoBytes + 1024 * 1024;

// opening the link never spends it: WhatsApp fetches every link it previews
export const load: PageServerLoad = async ({ params }) => {
  const [link, { googleReviewUrl }] = await Promise.all([
    app.public.reviews.queries
      .findLink(params.token)
      .catch((cause: unknown) => {
        if (isAppError(cause) && cause.kind === "NOT_FOUND") error(404);
        throw cause;
      }),
    getStoreSettings(),
  ]);
  return { ...link, googleReviewUrl };
};

export const actions: Actions = {
  default: async ({ params, request, getClientAddress }) => {
    const limit = await ratelimit?.review.limit(getClientAddress());
    if (limit?.success === false) return fail(429, { error: "tooMany" });
    // refused before the body is read into memory
    if (Number(request.headers.get("content-length")) > MAX_BODY_BYTES) {
      return fail(413, { error: "photos" });
    }

    const form = await request.formData();
    const review = submitReviewInputSchema.safeParse(Object.fromEntries(form));
    if (!review.success) return fail(400, { error: "failed" });
    const photos = form
      .getAll("photos")
      .filter((photo): photo is File => photo instanceof File);

    try {
      await app.public.reviews.mutations.submit(
        params.token,
        review.data,
        photos,
      );
    } catch (cause) {
      if (isAppError(cause) && cause.kind === "BAD_REQUEST") {
        return fail(400, { error: "photos" });
      }
      console.error("Could not save a review", cause);
      return fail(500, { error: "failed" });
    }
    // saved, or the link was spent or expired meanwhile: the page reloads its data and says which
  },
};
