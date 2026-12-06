import { mount } from "svelte";
import {
  toast as toaster,
  type Toaster,
  type ToastOptions as RegionToastOptions,
} from "@ui-sdk/core/toast";
import type { ToastContent } from "@ui-sdk/svelte/toast";

export { isToastInteraction } from "./is-toast-interaction";

type ToastType = "success" | "info" | "warning" | "error" | "loading";
export type ToastOptions = Omit<
  RegionToastOptions<ToastContent>,
  "title" | "type"
>;

// the shared toaster takes snippets as well as text; core types it for text
const sdk = toaster as unknown as Toaster<ToastContent>;
let region: Promise<unknown> | undefined;

// the region and its styles load with the first toast, so pages that never toast don't ship them
function placeRegion() {
  region ??= import("./toaster.svelte").then(({ default: Toaster }) =>
    mount(Toaster, { target: document.body }),
  );
}

function show(
  type: ToastType | undefined,
  title: ToastContent,
  options?: ToastOptions,
) {
  placeRegion();
  // Re-showing an id merges into the toast that is up, so a loading toast's description doesn't linger on its success.
  // The region's own defaults already match ours: 5s, loading stays, errors assertive.
  return sdk({ type, title, description: undefined, ...options });
}

/**
 * Shows a toast and returns its id. `toast.loading` stays until it is
 * dismissed or re-shown under the same `id` as a success or an error.
 */
export const toast = Object.assign(
  (title: ToastContent, options?: ToastOptions) =>
    show(undefined, title, options),
  {
    success: (title: ToastContent, options?: ToastOptions) =>
      show("success", title, options),
    info: (title: ToastContent, options?: ToastOptions) =>
      show("info", title, options),
    warning: (title: ToastContent, options?: ToastOptions) =>
      show("warning", title, options),
    error: (title: ToastContent, options?: ToastOptions) =>
      show("error", title, options),
    loading: (title: ToastContent, options?: ToastOptions) =>
      show("loading", title, options),
    promise: ((...args) => {
      placeRegion();
      return sdk.promise(...args);
    }) as typeof sdk.promise,
    update: sdk.update,
    dismiss: sdk.dismiss,
  },
);
