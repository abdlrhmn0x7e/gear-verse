/**
 * Fails when the Arabic copy uses a word it avoids. `inlang check` (run first by `bun run check:messages`) covers the
 * rest: missing and empty translations, and variables or markup a translation drops.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const ARABIC_DIR = join(import.meta.dirname, "../messages/ar");
// جير reads as something else in Arabic, and الرف doesn't land as "the shelf" the way it does in English.
const AVOIDED_WORDS: [RegExp, string][] = [
  [/(?<!\p{L})(?:ال|بال|لل)?جير(?!\p{L})/u, "منتجات"],
  [/(?<!\p{L})(?:ال|بال|لل|عال)?رف(?!\p{L})/u, "التشكيلة"],
];

const problems: string[] = [];
for (const file of readdirSync(ARABIC_DIR).filter((name) =>
  name.endsWith(".json"),
)) {
  const messages = JSON.parse(
    readFileSync(join(ARABIC_DIR, file), "utf8"),
  ) as Record<string, unknown>;
  for (const [key, value] of Object.entries(messages)) {
    // a variant message is an array; its forms are checked as one string
    const text = JSON.stringify(value);
    for (const [word, instead] of AVOIDED_WORDS) {
      const found = word.exec(text)?.[0];
      if (found)
        problems.push(`ar/${file}: "${key}" says ${found}, write ${instead}`);
    }
  }
}

if (problems.length > 0) {
  console.error(
    `Arabic copy needs fixing:\n${problems.map((p) => `  ${p}`).join("\n")}`,
  );
  process.exit(1);
}
console.log("Arabic copy avoids جير and الرف.");
