import { type Config } from "drizzle-kit";

export default {
  schema: "./src/server/db/schema",
  dialect: "postgresql",
  dbCredentials: {
    // drizzle-kit runs outside SvelteKit; it loads .env itself
    url: process.env.DATABASE_URL!,
  },
} satisfies Config;
