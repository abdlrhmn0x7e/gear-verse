/**
 * Proves the Paraglide catalogs say what the next-intl catalogs said. For every key in every locale it renders the
 * ICU source with intl-messageformat (what next-intl runs) and the compiled Paraglide message with the same inputs,
 * and compares the output. Plural arguments run through counts that hit every Arabic plural category, select
 * arguments through each branch and one unmatched value, and markup renders as <tag>…</tag> on both sides, so a lost
 * key, parameter, plural or select branch, or tag fails the run.
 *
 *   bun scripts/verify-converted-messages.ts <next-intl messages dir>
 *
 * The next-intl catalogs live in git history: `git archive 190936d src/messages | tar -x -C /tmp/next-intl`.
 */
import {
  parse,
  TYPE,
  type MessageFormatElement,
} from "@formatjs/icu-messageformat-parser";
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { IntlMessageFormat } from "intl-messageformat";
import { messageKey, readNextIntl } from "./convert-messages";

const ROOT = join(import.meta.dirname, "..");
const sourceDir = process.argv[2];
if (!sourceDir) {
  console.error(
    "usage: bun scripts/verify-converted-messages.ts <next-intl messages dir>",
  );
  process.exit(2);
}

// 0, 1, 2, 3-10 (few), 11-99 (many) and 100+ (other) cover every Arabic plural category
const COUNTS = [0, 1, 2, 3, 11, 100, 1234];

const outdir = mkdtempSync(join(tmpdir(), "paraglide-verify-"));
execFileSync(
  join(ROOT, "node_modules/.bin/paraglide-js"),
  [
    "compile",
    "--project",
    join(ROOT, "project.inlang"),
    "--outdir",
    outdir,
    "--silent",
    "--no-emit-ts-declarations",
  ],
  { stdio: "inherit" },
);

type Part = { type: string; value?: string; name?: string };
type Compiled = ((inputs: object, options: { locale: string }) => string) & {
  parts?: (inputs: object, options: { locale: string }) => Part[];
};
const m = (await import(join(outdir, "messages.js"))) as Record<
  string,
  Compiled
>;

/** Arguments and their kinds, read from the ICU source. */
function argsOf(
  elements: MessageFormatElement[],
  args = new Map<string, string[] | "plain" | "count">(),
) {
  for (const el of elements) {
    if (el.type === TYPE.argument && !args.has(el.value))
      args.set(el.value, "plain");
    if (el.type === TYPE.plural) args.set(el.value, "count");
    if (el.type === TYPE.select)
      args.set(el.value, [
        ...Object.keys(el.options).filter((k) => k !== "other"),
        "unmatched",
      ]);
    if (el.type === TYPE.select || el.type === TYPE.plural)
      for (const option of Object.values(el.options))
        argsOf(option.value, args);
    if (el.type === TYPE.tag) argsOf(el.children, args);
  }
  return args;
}

function inputCombos(icu: string) {
  const args = argsOf(parse(icu, { ignoreTag: false }));
  let combos: Record<string, unknown>[] = [{}];
  for (const [name, kind] of args) {
    const values =
      kind === "plain" ? [`«${name}»`] : kind === "count" ? COUNTS : kind;
    combos = combos.flatMap((combo) =>
      values.map((value) => ({ ...combo, [name]: value })),
    );
  }
  return combos;
}

function tagsOf(icu: string) {
  const tags = new Set<string>();
  const walk = (elements: MessageFormatElement[]) => {
    for (const el of elements) {
      if (el.type === TYPE.tag) {
        tags.add(el.value);
        walk(el.children);
      }
      if (el.type === TYPE.select || el.type === TYPE.plural)
        for (const option of Object.values(el.options)) walk(option.value);
    }
  };
  walk(parse(icu, { ignoreTag: false }));
  return tags;
}

function renderParaglide(message: Compiled, inputs: object, locale: string) {
  if (!message.parts) return message(inputs, { locale });
  return message
    .parts(inputs, { locale })
    .map((part) => {
      if (part.type === "text") return part.value;
      if (part.type === "markup-start") return `<${part.name}>`;
      if (part.type === "markup-end") return `</${part.name}>`;
      return `<${part.name}></${part.name}>`;
    })
    .join("");
}

const catalogs = readNextIntl(sourceDir);
const problems: string[] = [];
const counts: Record<string, number> = {};
let renders = 0;

for (const [locale, byNamespace] of Object.entries(catalogs)) {
  counts[locale] = 0;
  for (const [namespace, entries] of Object.entries(byNamespace)) {
    for (const [path, icu] of entries) {
      counts[locale]++;
      const key = messageKey(namespace, path);
      const message = m[key];
      if (!message) {
        problems.push(`${locale} ${key}: missing (from ${namespace}.${path})`);
        continue;
      }
      const tagHandlers = Object.fromEntries(
        [...tagsOf(icu)].map((tag) => [
          tag,
          (chunks: unknown[]) => `<${tag}>${chunks.join("")}</${tag}>`,
        ]),
      );
      const source = new IntlMessageFormat(icu, locale);
      for (const inputs of inputCombos(icu)) {
        renders++;
        const formatted = source.format({ ...inputs, ...tagHandlers });
        const expected = Array.isArray(formatted)
          ? formatted.join("")
          : String(formatted);
        const actual = renderParaglide(message, inputs, locale);
        if (actual !== expected) {
          problems.push(
            `${locale} ${key} ${JSON.stringify(inputs)}\n    next-intl: ${expected}\n    paraglide: ${actual}`,
          );
        }
      }
    }
  }
}

const summary = Object.entries(counts)
  .map(([locale, n]) => `${locale} ${n} keys`)
  .join(", ");
if (problems.length > 0) {
  console.error(
    `${problems.length} messages differ (${summary}):\n${problems.map((p) => `  ${p}`).join("\n")}`,
  );
  process.exit(1);
}
console.log(
  `All messages match next-intl: ${summary}, ${renders} renders compared.`,
);
