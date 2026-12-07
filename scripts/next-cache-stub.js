// Appended to the live Worker's entry by `bun run deploy:live`. The Next.js Worker owned this Durable Object class,
// and a deploy that stops exporting it must delete it, after which Cloudflare refuses a rollback to Next.js.
// Remove this file, with a `deleted_classes` migration in wrangler.live.jsonc, once Next.js is no longer a rollback target.
import { DurableObject } from "cloudflare:workers";

export class DOQueueHandler extends DurableObject {}
