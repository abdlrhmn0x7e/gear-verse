/**
 * Converts the next-intl catalogs (ICU MessageFormat, one nested JSON file per namespace per locale) into Paraglide
 * catalogs in the inlang message format, one flat file per namespace per locale under messages/{locale}/, and writes
 * the matching pathPattern list into project.inlang/settings.json.
 *
 * Key rule: `t("details.loadingReviews")` in the `products` namespace becomes `m.products_details_loadingReviews()`:
 * the namespace and every path segment joined with "_", and "-" inside a segment replaced by "_".
 *
 * The next-intl catalogs were removed after the conversion. To rerun it from them:
 *   mkdir -p /tmp/next-intl && git archive 190936d src/messages | tar -x -C /tmp/next-intl && bun scripts/convert-messages.ts /tmp/next-intl/src/messages
 * then `bun scripts/verify-converted-messages.ts /tmp/next-intl/src/messages` to prove nothing was lost.
 */
import {
  parse,
  TYPE,
  type MessageFormatElement,
  type PluralElement,
  type SelectElement,
} from "@formatjs/icu-messageformat-parser";
import {
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const OUT_DIR = join(ROOT, "messages");
const SETTINGS = join(ROOT, "project.inlang/settings.json");

type Tree = { [key: string]: string | Tree };

export function messageKey(namespace: string, path: string) {
  return `${namespace}.${path}`.replace(/[.-]/g, "_");
}

export function flatten(tree: Tree, prefix = ""): [string, string][] {
  return Object.entries(tree).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof value === "string" ? [[path, value]] : flatten(value, path);
  });
}

export function readNextIntl(sourceDir: string) {
  const locales = readdirSync(sourceDir).filter(
    (name) => !name.startsWith("."),
  );
  return Object.fromEntries(
    locales.map((locale) => {
      const files = readdirSync(join(sourceDir, locale)).filter((file) =>
        file.endsWith(".json"),
      );
      const namespaces = files.map((file) => {
        const namespace = file.slice(0, -".json".length);
        const tree = JSON.parse(
          readFileSync(join(sourceDir, locale, file), "utf8"),
        ) as Tree;
        return [namespace, flatten(tree)] as const;
      });
      return [locale, Object.fromEntries(namespaces)];
    }),
  ) as Record<string, Record<string, [string, string][]>>;
}

// --- ICU -> inlang message format ---

type Branching = PluralElement | SelectElement;

/** A selector the message branches on: one per select, and for a plural one category selector plus, when the plural has `=n` branches, an exact-number selector before it. */
type Selector = {
  arg: string;
  kind: "select" | "plural";
  keys: string[];
  ordinal: boolean;
};

const isBranching = (el: MessageFormatElement): el is Branching =>
  el.type === TYPE.select || el.type === TYPE.plural;

function collectBranchings(
  elements: MessageFormatElement[],
  found: Branching[] = [],
) {
  for (const el of elements) {
    if (isBranching(el)) {
      found.push(el);
      for (const option of Object.values(el.options))
        collectBranchings(option.value, found);
    } else if (el.type === TYPE.tag) {
      collectBranchings(el.children, found);
    }
  }
  return found;
}

function collectInputs(
  elements: MessageFormatElement[],
  found = new Set<string>(),
) {
  for (const el of elements) {
    if (el.type === TYPE.argument || isBranching(el)) found.add(el.value);
    if (isBranching(el))
      for (const option of Object.values(el.options))
        collectInputs(option.value, found);
    if (el.type === TYPE.tag) collectInputs(el.children, found);
    if (
      el.type === TYPE.number ||
      el.type === TYPE.date ||
      el.type === TYPE.time
    ) {
      throw new Error(
        `formatted argument {${el.value}} is not converted yet; add it to scripts/convert-messages.ts`,
      );
    }
  }
  return found;
}

const escapeText = (text: string) => text.replace(/[\\{}]/g, (c) => `\\${c}`);

/** One variant's pattern: the message with every select and plural resolved by `choice` (arg -> option key). */
function pattern(
  elements: MessageFormatElement[],
  choice: Map<string, string>,
  poundArg?: string,
): string {
  return elements
    .map((el) => {
      switch (el.type) {
        case TYPE.literal:
          return escapeText(el.value);
        case TYPE.argument:
          return `{${el.value}}`;
        case TYPE.pound:
          if (!poundArg) throw new Error("# outside a plural");
          return `{${poundArg}: icu:pound}`;
        case TYPE.tag:
          return el.children.length === 0
            ? `{#${el.value}/}`
            : `{#${el.value}}${pattern(el.children, choice, poundArg)}{/${el.value}}`;
        case TYPE.select:
        case TYPE.plural: {
          const key = choice.get(el.value)!;
          const option = el.options[key] ?? el.options.other;
          if (!option)
            throw new Error(`{${el.value}} has no "${key}" or "other" branch`);
          const inner = el.type === TYPE.plural ? el.value : poundArg;
          return pattern(option.value, choice, inner);
        }
        default:
          throw new Error(`unsupported ICU element type ${el.type}`);
      }
    })
    .join("");
}

function selectorsOf(branchings: Branching[]) {
  const byArg = new Map<string, Selector>();
  for (const el of branchings) {
    const keys = Object.keys(el.options);
    const kind = el.type === TYPE.plural ? "plural" : "select";
    const ordinal = el.type === TYPE.plural && el.pluralType === "ordinal";
    if (el.type === TYPE.plural && el.offset)
      throw new Error(`plural offset on {${el.value}} is not converted yet`);
    const seen = byArg.get(el.value);
    if (seen && (seen.kind !== kind || seen.keys.join() !== keys.join())) {
      throw new Error(`{${el.value}} branches twice with different options`);
    }
    byArg.set(el.value, { arg: el.value, kind, keys, ordinal });
  }
  return [...byArg.values()];
}

function product<T>(lists: T[][]): T[][] {
  return lists.reduce<T[][]>(
    (acc, list) =>
      acc.flatMap((prefix) => list.map((item) => [...prefix, item])),
    [[]],
  );
}

type InlangComplex = [
  {
    declarations: string[];
    selectors: string[];
    match: Record<string, string>;
  },
];

export function convertMessage(icu: string): string | InlangComplex {
  const ast = parse(icu, { ignoreTag: false });
  const inputs = collectInputs(ast);
  const selectors = selectorsOf(collectBranchings(ast));
  if (selectors.length === 0) return pattern(ast, new Map());

  const declarations = [...inputs].map((name) => `input ${name}`);
  const selectorNames: string[] = [];
  for (const s of selectors) {
    if (s.kind === "select") {
      selectorNames.push(s.arg);
      continue;
    }
    // the exact-number alias goes first, so `=0` wins over a category that also covers 0
    if (s.keys.some((k) => k.startsWith("="))) {
      declarations.push(`local ${s.arg}PluralExact = ${s.arg}`);
      selectorNames.push(`${s.arg}PluralExact`);
    }
    declarations.push(
      `local ${s.arg}Plural = ${s.arg}: plural${s.ordinal ? " type=ordinal" : ""}`,
    );
    selectorNames.push(`${s.arg}Plural`);
  }

  const match: Record<string, string> = {};
  for (const combo of product(selectors.map((s) => s.keys))) {
    const choice = new Map(selectors.map((s, i) => [s.arg, combo[i]!]));
    const conditions = selectors.flatMap((s, i) => {
      const key = combo[i]!;
      const value = key === "other" ? "*" : key;
      if (s.kind === "select") return [`${s.arg}=${value}`];
      const hasExact = s.keys.some((k) => k.startsWith("="));
      if (key.startsWith("="))
        return [`${s.arg}PluralExact=${key.slice(1)}`, `${s.arg}Plural=*`];
      return hasExact
        ? [`${s.arg}PluralExact=*`, `${s.arg}Plural=${value}`]
        : [`${s.arg}Plural=${value}`];
    });
    match[conditions.join(", ")] = pattern(ast, choice);
  }
  return [{ declarations, selectors: selectorNames, match }];
}

// --- write ---

function main(sourceDir: string) {
  const catalogs = readNextIntl(sourceDir);
  const namespaces = Object.keys(catalogs.en ?? {}).sort();
  rmSync(OUT_DIR, { recursive: true, force: true });

  for (const [locale, byNamespace] of Object.entries(catalogs)) {
    mkdirSync(join(OUT_DIR, locale), { recursive: true });
    for (const [namespace, entries] of Object.entries(byNamespace)) {
      const out: Record<string, unknown> = {
        $schema: "https://inlang.com/schema/inlang-message-format",
      };
      for (const [path, icu] of entries) {
        const key = messageKey(namespace, path);
        if (key in out)
          throw new Error(
            `${locale}/${namespace}: "${path}" maps to ${key}, which another key already took`,
          );
        try {
          out[key] = convertMessage(icu);
        } catch (error) {
          throw new Error(
            `${locale}/${namespace}: "${path}": ${(error as Error).message}`,
          );
        }
      }
      writeFileSync(
        join(OUT_DIR, locale, `${namespace}.json`),
        `${JSON.stringify(out, null, "\t")}\n`,
      );
    }
  }

  const settings = JSON.parse(readFileSync(SETTINGS, "utf8")) as Record<
    string,
    Record<string, unknown>
  >;
  settings["plugin.inlang.messageFormat"] = {
    pathPattern: namespaces.map(
      (namespace) => `./messages/{locale}/${namespace}.json`,
    ),
  };
  writeFileSync(SETTINGS, `${JSON.stringify(settings, null, "\t")}\n`);
  console.log(
    `Converted ${namespaces.length} namespaces for ${Object.keys(catalogs).join(", ")} into messages/.`,
  );
}

if (import.meta.main) main(process.argv[2] ?? join(ROOT, "src/messages"));
