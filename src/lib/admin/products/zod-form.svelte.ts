import type z from "zod";
import { deepEqual } from "./dirty.ts";

/**
 * A form's values checked against a zod schema, as react-hook-form with `zodResolver` did for the legacy product and
 * variant forms: nothing shows until the first submit, then each change checks again. Errors are keyed by dotted path
 * (`options.0.values.1.value`). The product form needs the exact values and dirty fields legacy sent, which a form
 * library's own defaults and merging would sit between, so the state is held here as is.
 */
export class ZodForm<Values, Schema extends z.ZodType> {
  values = $state() as Values;
  defaults = $state.raw() as Values;
  submitted = $state(false);
  /** Paths checked on their own with `trigger`, which show their errors before a submit. */
  #triggered = $state<string[]>([]);
  readonly #schema: Schema;
  readonly result = $derived.by(() =>
    this.submitted || this.#triggered.length > 0
      ? this.#schema.safeParse(this.values)
      : null,
  );
  /** The first message for each path, once the form was submitted or the path triggered. */
  readonly errors = $derived.by(() => {
    const errors: Record<string, string> = {};
    for (const issue of this.result?.error?.issues ?? []) {
      const path = issue.path.join(".");
      if (!this.submitted && !this.#triggered.some((p) => isUnder(path, p)))
        continue;
      errors[path] ??= issue.message;
    }
    return errors;
  });
  readonly isDirty = $derived(!deepEqual(this.defaults, this.values));

  constructor(schema: Schema, defaults: Values) {
    this.#schema = schema;
    this.reset(defaults);
  }

  /** The message for a path, or for anything under it with `nested`. */
  error(path: string, nested = false) {
    if (this.errors[path] || !nested) return this.errors[path];
    return Object.entries(this.errors).find(([key]) => isUnder(key, path))?.[1];
  }

  /** Checks one path, as react-hook-form's `trigger` did, and shows its errors from then on. */
  trigger(path: string) {
    if (!this.#triggered.includes(path)) this.#triggered.push(path);
    const result = this.#schema.safeParse($state.snapshot(this.values));
    return !result.error?.issues.some((issue) =>
      isUnder(issue.path.join("."), path),
    );
  }

  /** Starts over from `values`: they become what the form counts changes against. */
  reset(values: Values) {
    this.defaults = structuredClone($state.snapshot(values) as Values);
    this.values = structuredClone(this.defaults);
    this.submitted = false;
    this.#triggered = [];
  }

  /** Checks every field. Valid, it hands over the parsed values; invalid, the top-level fields with errors. */
  submit(
    onValid: (parsed: z.output<Schema>) => void,
    onInvalid?: (fields: string[]) => void,
  ) {
    this.submitted = true;
    const result = this.#schema.safeParse($state.snapshot(this.values));
    if (result.success) return onValid(result.data);
    onInvalid?.([
      ...new Set(result.error.issues.map((issue) => String(issue.path[0]))),
    ]);
  }
}

const isUnder = (path: string, parent: string) =>
  path === parent || path.startsWith(`${parent}.`);
