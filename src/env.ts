import { defineEnvVars } from "@sveltejs/kit/env";
import { z } from "zod";

// an empty value in .env reads as unset, so `KEY=""` switches an optional feature off
const schema =
  <T extends z.ZodType>(type: T) =>
  (value: string | undefined): z.output<T> =>
    type.parse(value === "" ? undefined : value);

export const variables = defineEnvVars({
  DATABASE_URL: { schema: schema(z.url()) },
  NODE_ENV: {
    schema: schema(
      z.enum(["development", "test", "production"]).default("development"),
    ),
  },
  BETTER_AUTH_SECRET: { schema: schema(z.string()) },
  GOOGLE_CLIENT_ID: { schema: schema(z.string()) },
  GOOGLE_CLIENT_SECRET: { schema: schema(z.string()) },
  AWS_S3_BUCKET_NAME: { schema: schema(z.string()) },
  AWS_S3_REGION: { schema: schema(z.string()) },
  AWS_S3_ACCESS_KEY_ID: { schema: schema(z.string()) },
  AWS_S3_SECRET_ACCESS_KEY: { schema: schema(z.string()) },

  // Sentry is optional: without a DSN the SDK stays disabled, without a token source maps are not uploaded
  SENTRY_AUTH_TOKEN: { schema: schema(z.string().optional()) },

  UPSTASH_REDIS_REST_URL: { schema: schema(z.string().optional()) },
  UPSTASH_REDIS_REST_TOKEN: { schema: schema(z.string().optional()) },

  // Order emails are optional: without both, orders are placed without sending any
  RESEND_API_KEY: { schema: schema(z.string().optional()) },
  ORDER_EMAIL_FROM: {
    description:
      'A sender on a domain verified in Resend, e.g. "Gear Verse <orders@yourdomain.com>"',
    schema: schema(z.string().optional()),
  },

  // static, like Next's NEXT_PUBLIC_ variables: inlined at build time
  PUBLIC_APP_URL: { public: true, static: true, schema: schema(z.url()) },
  PUBLIC_SENTRY_DSN: {
    public: true,
    static: true,
    schema: schema(z.string().optional()),
  },
});
