import { createMutation, useQueryClient } from "@tanstack/svelte-query";
import { toast } from "#lib/components/ui/toast/index.ts";
import { uploadFiles } from "./upload.ts";

/**
 * Uploads files and records them as media, then refreshes every media query.
 * `progress` is the share of bytes sent, from 0 to 1, while it runs.
 */
export function createUploadMutation() {
  const queryClient = useQueryClient();
  let progress = $state(0);

  const mutation = createMutation(() => ({
    mutationFn: (files: File[]) => {
      progress = 0;
      return uploadFiles(files, (value) => (progress = value));
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["admin", "media"] }),
    onError: (error) =>
      toast.error(error.message || "Couldn't upload the files. Try again."),
  }));

  return {
    get mutation() {
      return mutation;
    },
    get progress() {
      return progress;
    },
  };
}
