// English keeps its unprefixed URLs; Arabic lives under /ar. Paraglide reads the same two tags from project.inlang.
export const routing = {
  locales: ["en", "ar"],
  defaultLocale: "en",
} as const;

export type Locale = (typeof routing.locales)[number];
