import { MAX_UPLOAD_SIZE_BYTES } from "#lib/schemas/contracts/admin/s3.ts";
import { trpc, type RouterOutput } from "#lib/trpc.ts";

/** The images the upload routes accept: the same types and size limit the server checks. */
export const IMAGE_UPLOAD = {
  types: ["image/png", "image/jpeg", "image/webp"],
  /** For the file picker's `accept`. */
  accept: "image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp",
  maxSize: MAX_UPLOAD_SIZE_BYTES,
};

export type FileRejection = { file: File; reason: "type" | "size" };
export type UploadedMedia =
  RouterOutput["admin"]["media"]["mutations"]["createMany"];

/** Splits files into those the upload accepts and those it would refuse, with why. */
export function checkImageFiles(
  files: File[],
  { types = IMAGE_UPLOAD.types, maxSize = IMAGE_UPLOAD.maxSize } = {},
) {
  const accepted: File[] = [];
  const rejected: FileRejection[] = [];
  for (const file of files) {
    if (!types.includes(file.type)) rejected.push({ file, reason: "type" });
    else if (file.size > maxSize) rejected.push({ file, reason: "size" });
    else accepted.push(file);
  }
  return { accepted, rejected };
}

const REJECTION_REASONS = {
  size: "is over 10 MB",
  type: "isn't a PNG, JPG or WebP image",
} satisfies Record<FileRejection["reason"], string>;

/** One message per drop, naming the first file left out and why. */
export function rejectionMessage(rejections: FileRejection[]) {
  const [first] = rejections;
  if (!first) return undefined;

  const others = rejections.length - 1;
  const more =
    others > 0
      ? ` ${others} more file${others === 1 ? " wasn't" : "s weren't"} uploaded either.`
      : "";

  return `${first.file.name} ${REJECTION_REASONS[first.reason]}, so it wasn't uploaded.${more}`;
}

type StoredFile = { name: string; mimeType: string; url: string };

/** Sends one file to the upload route, reporting bytes sent; fetch can't report upload progress. */
export function uploadFile(file: File, onProgress?: (loaded: number) => void) {
  return new Promise<StoredFile>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(
      "PUT",
      `/admin/media/upload?name=${encodeURIComponent(file.name)}`,
    );
    xhr.responseType = "json";
    xhr.setRequestHeader("Content-Type", file.type);
    xhr.upload.onprogress = (event) => onProgress?.(event.loaded);
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
        ? resolve(xhr.response)
        : reject(new Error(xhr.response?.message));
    xhr.onerror = () => reject(new Error());
    xhr.send(file);
  });
}

/**
 * Uploads files through `/admin/media/upload`, then records them as media.
 * `onProgress` hears the share of bytes sent, from 0 to 1.
 */
export async function uploadFiles(
  files: File[],
  onProgress?: (progress: number) => void,
): Promise<UploadedMedia> {
  const total = files.reduce((sum, file) => sum + file.size, 0) || 1;
  const loaded = new Map<File, number>();
  const uploads = await Promise.allSettled(
    files.map((file) =>
      uploadFile(file, (bytes) => {
        loaded.set(file, bytes);
        onProgress?.([...loaded.values()].reduce((a, b) => a + b, 0) / total);
      }),
    ),
  );

  // record nothing unless every file reached the bucket, so no media points at a missing file
  const failed = uploads.filter((upload) => upload.status === "rejected");
  if (failed.length > 0) {
    const reason = failed[0]!.reason?.message;
    const count =
      failed.length === uploads.length
        ? "Couldn't upload the files."
        : `Couldn't upload ${failed.length} of ${uploads.length} files.`;
    throw new Error(reason ? `${count} ${reason}.` : `${count} Try again.`);
  }

  return trpc.admin.media.mutations.createMany.mutate(
    uploads.map(
      (upload) => (upload as PromiseFulfilledResult<StoredFile>).value,
    ),
  );
}
