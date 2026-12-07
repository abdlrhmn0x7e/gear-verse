import { json } from "@sveltejs/kit";
import cuid from "cuid";
import { s3GetPresignedUrl } from "#lib/s3.ts";
import {
  MAX_UPLOAD_SIZE_BYTES,
  s3GetPresignedUrlInputSchema,
} from "#lib/schemas/contracts/admin/s3.ts";
import type { RequestHandler } from "./$types";

const refuse = (status: number, message: string) =>
  json({ message }, { status });

/**
 * An admin's browser sends one image here and the server passes it on to S3. The browser doesn't send it to S3
 * itself, because the bucket's CORS then has to name the site's origin, and uploads broke when the site moved from
 * www to the apex. `hooks.server.ts` answers 404 to anyone but an admin under /admin.
 */
export const PUT: RequestHandler = async ({ request, url }) => {
  if (Number(request.headers.get("content-length")) > MAX_UPLOAD_SIZE_BYTES) {
    return refuse(413, "Files can be up to 10 MB");
  }
  const body = await request.arrayBuffer();
  const input = s3GetPresignedUrlInputSchema.safeParse({
    fileId: cuid(),
    name: url.searchParams.get("name"),
    mimeType: request.headers.get("content-type"),
    size: body.byteLength,
  });
  if (!input.success) {
    return refuse(400, input.error.issues[0]?.message ?? "Invalid file");
  }

  // the URL signs the type and the size, so S3 holds the upload to what was checked here
  const presigned = await s3GetPresignedUrl(input.data);
  const response = await fetch(presigned.url, {
    method: "PUT",
    body,
    headers: { "content-type": input.data.mimeType },
  }).catch(() => null);
  if (!response?.ok) {
    // S3 names its reason in a <Code>; an admin reading the toast can pass it on
    const code = (await response?.text())?.match(/<Code>([^<]+)</)?.[1];
    return refuse(
      502,
      `The image store refused the file (${code ?? response?.status ?? "no answer"})`,
    );
  }

  return json({
    name: input.data.name,
    mimeType: input.data.mimeType,
    url: presigned.accessUrl,
  });
};
