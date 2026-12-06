/**
 * Runs a command with wrangler's local Hyperdrive pointed at DATABASE_URL, so `bun run dev` and `bun run preview` need
 * nothing beyond .env. Bun loads .env into this process and the command inherits it.
 * Usage: `bun scripts/local-hyperdrive.ts vite dev`
 */
import { spawn } from "node:child_process";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("Set DATABASE_URL in .env");

const [command, ...args] = process.argv.slice(2);
if (!command) throw new Error("Pass the command to run");

spawn(command, args, {
  stdio: "inherit",
  env: {
    ...process.env,
    CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE: url,
  },
}).on("exit", (code) => process.exit(code ?? 1));
