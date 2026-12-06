/**
 * Run `build` or `dev` with `SKIP_ENV_VALIDATION` to skip env validation. This is especially useful
 * for Docker builds.
 */
import "./src/env.js";
import { withSentryConfig } from "@sentry/nextjs/config";
import createNextIntlPlugin from "next-intl/plugin";
import { env } from "./src/env.js";

/** @type {import("next").NextConfig} */
const config = {
  // Cloudflare's adapter can't resume Partial Prerendering yet (opennextjs-cloudflare#1318), so pages render whole
  // while `use cache` keeps caching their data
  cacheComponents: false,
  // Every cached read is expired by its tag when the admin or a checkout changes the data, so the built-in 15-minute
  // revalidate only re-rendered unchanged pages for crawlers and prefetches, which used up Vercel's CPU allowance.
  // Redefining "default" covers each `use cache` that calls no cacheLife.
  cacheLife: {
    default: {
      stale: 300, // 5 minutes
      revalidate: 86400, // 1 day
      expire: 2592000, // 30 days
    },
  },
  reactCompiler: true,
  experimental: {
    useCache: true,
    turbopackRustReactCompiler: true,
    // On Vercel the restored Turbopack build cache recompiled from cold anyway (72s for a 4-file change, 3.2s locally),
    // so it only added ~16s of compaction before deploy and a 936 MB cache upload after. Dev keeps its cache.
    turbopackFileSystemCacheForBuild: false,
    // the storefront's root layout sits under [locale] and the admin has its own, so unmatched URLs need a 404 of their own
    globalNotFound: true,
  },
  // left unbundled so the Workers build resolves their workerd entries: postgres's cloudflare:sockets client, Sentry's edge SDK
  serverExternalPackages: ["postgres", "@sentry/nextjs"],
  typescript: {
    ignoreBuildErrors: true,
  },
  // Sentry registers this ESM hook by file path, so the trace misses it and the package.json that marks it ESM
  outputFileTracingIncludes: {
    "/*": ["./node_modules/@sentry/server-runtime-injection/build/esm/**/*"],
  },
  // shortcut: hand-listed renamed product slugs, until slug edits in the admin record their own redirects
  async redirects() {
    return ["", "/ar"].map((prefix) => ({
      source: `${prefix}/products/razer-huntman-v3-pro-tenekyeless-8khz-white-editiongood-condition`,
      destination: `${prefix}/products/razer-huntsman-v3-pro-tenkeyless-8khz-white-edition-used`,
      permanent: true,
    }));
  },
  images: {
    // shortcut: Vercel's optimizer quota ran out (402 OPTIMIZED_IMAGE_REQUEST_PAYMENT_REQUIRED), so images load straight from S3; remove once the quota is back
    unoptimized: true,
    // media keys are fresh cuids that never change, so a month-long cache can't go stale; the 4-hour default re-bills every width six times a day
    minimumCacheTTL: 2678400, // 31 days
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.amazonaws.com",
      },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
    ],
  },
};

export default withSentryConfig(createNextIntlPlugin()(config), {
  org: "gear-verse",
  project: "javascript-nextjs",

  // Only print logs for uploading source maps in CI
  // Set to `true` to suppress logs
  silent: !process.env.CI,

  // Pass the auth token
  authToken: env.SENTRY_AUTH_TOKEN,

  // Skip source map upload when no auth token is configured
  sourcemaps: {
    disable: !env.SENTRY_AUTH_TOKEN,
  },

  // Upload a larger set of source maps for prettier stack traces (increases build time)
  widenClientFileUpload: true,

  bundleSizeOptimizations: {
    excludeDebugStatements: true,
  },

  // Avoid Ad Blockers
  tunnelRoute: true,

  // its diagnostics-channel hooks only work on Node and add ~3 MB to the Worker, past Cloudflare's 10 MiB limit
  buildTimeInstrumentation: false,

  // Capture React components names
  reactComponentAnnotation: {
    enabled: true,
  },
});
