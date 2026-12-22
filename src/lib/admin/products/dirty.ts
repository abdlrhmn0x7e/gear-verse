/**
 * Which product form fields differ from the values the form opened on, in react-hook-form's terms, so a save sends what
 * the legacy form sent. The legacy form registered each field below by its path, and react-hook-form marked a path
 * dirty while its value was not deep-equal to its default: the descriptions and the arrays as a whole, the SEO fields
 * and the stock one by one.
 */
import type { ProductFormValues } from "./product-form.ts";

const isPrimitive = (value: unknown) =>
  value === null || value === undefined || typeof value !== "object";

/** react-hook-form's `deepEqual`: same keys, same values, compared all the way down. */
export function deepEqual(a: unknown, b: unknown): boolean {
  if (isPrimitive(a) || isPrimitive(b)) return a === b;
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
  const left = a as Record<string, unknown>;
  const right = b as Record<string, unknown>;
  const keys = Object.keys(left);
  if (keys.length !== Object.keys(right).length) return false;
  return keys.every((key) => key in right && deepEqual(left[key], right[key]));
}

/** The form's registered field paths; a nested path is dirty on its own. */
const fieldPaths = [
  ["title"],
  ["summary"],
  ["description"],
  ["summaryAr"],
  ["descriptionAr"],
  ["media"],
  ["options"],
  ["variants"],
  ["published"],
  ["allowBackorder"],
  ["featureTags"],
  ["comingSoon"],
  ["price"],
  ["strikeThroughPrice"],
  ["originalCost"],
  ["inventory", "quantity"],
  ["brandId"],
  ["categoryId"],
  ["condition"],
  ["attributeIds"],
  ["seo", "pageTitle"],
  ["seo", "urlHandler"],
  ["seo", "metaDescription"],
  ["seo", "pageTitleAr"],
  ["seo", "metaDescriptionAr"],
] as const;

const at = (values: unknown, path: readonly string[]) =>
  path.reduce<unknown>(
    (value, key) => (value as Record<string, unknown> | undefined)?.[key],
    values,
  );

/** The dirty map `getDirtyFields` reads: `true` for each changed path, nested under its parent. */
export function formDirtyFields(
  defaults: ProductFormValues,
  values: ProductFormValues,
) {
  const dirty: Record<string, true | Record<string, true>> = {};
  for (const path of fieldPaths) {
    if (deepEqual(at(defaults, path), at(values, path))) continue;
    const [key, child] = path as readonly [string, string?];
    if (!child) dirty[key] = true;
    else dirty[key] = { ...(dirty[key] as Record<string, true>), [child]: true };
  }
  return dirty;
}
