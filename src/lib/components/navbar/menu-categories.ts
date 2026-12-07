import type { CategoryIconEnum } from "#lib/schemas/entities/category.ts";

/** A root category as the navbar, the phone menu and the footer link it. */
export type MenuCategory = {
  name: string;
  slug: string;
  icon: CategoryIconEnum;
  /** the name is still the English one on the Arabic site */
  fallback: { name: boolean };
};
