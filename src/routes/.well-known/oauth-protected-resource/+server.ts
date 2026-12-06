import { auth } from "#server/auth.ts";
import type { RequestHandler } from "./$types";

/** RFC 9728 metadata for the MCP endpoint; the mcp plugin answers it from better-auth's handler. */
export const GET: RequestHandler = ({ request }) => auth.handler(request);
