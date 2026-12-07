import { error } from "@sveltejs/kit";
import { dev } from "$app/env";

// the component showcase is a development tool: view it with `bun run dev`
export const load = () => {
  if (!dev) error(404);
};
