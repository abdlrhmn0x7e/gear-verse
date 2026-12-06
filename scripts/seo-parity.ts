/**
 * Compares the SEO head of pages on production and on a local server: the status (and redirect target),
 * X-Robots-Tag, <html lang dir>, <title>, every meta tag, link rel=canonical and rel=alternate, and every JSON-LD
 * block as parsed JSON. Each side's origin is replaced by {origin} first, so only real differences show.
 *
 *   bun scripts/seo-parity.ts /returns /ar/returns
 *   bun scripts/seo-parity.ts /products --local http://localhost:5173 --prod https://gearverse-eg.com
 *   bun scripts/seo-parity.ts /returns --all   # also compare the tags in IGNORED
 *
 * Exits 1 when any page differs.
 */

const DEFAULT_PROD = "https://gearverse-eg.com";
// `bun run preview`
const DEFAULT_LOCAL = "http://localhost:4173";

/** Meta tags left out unless --all: rendering hints from src/app.html, not SEO, and a Next.js build artifact. */
const IGNORED = new Set(["viewport", "text-scale", "next-size-adjust"]);

type Head = {
  status: string;
  robotsHeader: string | null;
  html: { lang: string | null; dir: string | null };
  title: string | null;
  /** "name=description" -> every content, in document order */
  meta: Map<string, string[]>;
  /** "canonical" or "alternate hreflang=ar" -> every href */
  links: Map<string, string[]>;
  jsonLd: unknown[];
  jsonLdErrors: string[];
};

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

function decode(text: string) {
  return text.replace(
    /&(#x[\da-f]+|#\d+|[a-z]+);/gi,
    (whole, entity: string) => {
      if (entity[0] === "#") {
        const hex = entity[1] === "x" || entity[1] === "X";
        return String.fromCodePoint(
          Number.parseInt(entity.slice(hex ? 2 : 1), hex ? 16 : 10),
        );
      }
      return ENTITIES[entity.toLowerCase()] ?? whole;
    },
  );
}

function push(map: Map<string, string[]>, key: string, value: string) {
  map.set(key, [...(map.get(key) ?? []), value]);
}

async function readHead(
  origin: string,
  path: string,
  all: boolean,
): Promise<Head> {
  const response = await fetch(new URL(path, origin), {
    redirect: "manual",
    headers: { "user-agent": "gear-verse-seo-parity" },
  });
  const location = response.headers.get("location");
  const head: Head = {
    status: location
      ? `${response.status} -> ${new URL(location, origin).href}`
      : String(response.status),
    robotsHeader: response.headers.get("x-robots-tag"),
    html: { lang: null, dir: null },
    title: null,
    meta: new Map(),
    links: new Map(),
    jsonLd: [],
    jsonLdErrors: [],
  };
  let title: string | null = null;
  let script: string | null = null;
  const attr = (
    el: { getAttribute(name: string): string | null },
    name: string,
  ) => {
    const value = el.getAttribute(name);
    return value === null ? null : decode(value);
  };

  await new HTMLRewriter()
    .on("html", {
      element(el) {
        head.html = { lang: attr(el, "lang"), dir: attr(el, "dir") };
      },
    })
    .on("title", {
      text(chunk) {
        title = (title ?? "") + chunk.text;
        if (chunk.lastInTextNode && head.title === null)
          head.title = decode(title);
      },
    })
    .on("meta", {
      element(el) {
        const name =
          attr(el, "name") ?? attr(el, "property") ?? attr(el, "http-equiv");
        if (!name || (!all && IGNORED.has(name))) return;
        const kind = el.hasAttribute("property")
          ? "property"
          : el.hasAttribute("name")
            ? "name"
            : "http-equiv";
        push(head.meta, `${kind}=${name}`, attr(el, "content") ?? "");
      },
    })
    .on("link", {
      element(el) {
        const rel = attr(el, "rel");
        if (rel === "canonical")
          push(head.links, "canonical", attr(el, "href") ?? "");
        if (rel === "alternate") {
          const lang = attr(el, "hreflang");
          push(
            head.links,
            lang
              ? `alternate hreflang=${lang}`
              : `alternate type=${attr(el, "type")}`,
            attr(el, "href") ?? "",
          );
        }
      },
    })
    .on('script[type="application/ld+json"]', {
      text(chunk) {
        script = (script ?? "") + chunk.text;
        if (!chunk.lastInTextNode) return;
        try {
          head.jsonLd.push(JSON.parse(script));
        } catch (error) {
          head.jsonLdErrors.push(
            `invalid JSON-LD: ${(error as Error).message}`,
          );
        }
        script = null;
      },
    })
    .transform(response)
    .text();
  return head;
}

/** Every string in `value` with `origin` swapped for {origin}. */
function normalize<T>(value: T, origin: string): T {
  const swap = (text: string) => text.split(origin).join("{origin}");
  if (typeof value === "string") return swap(value) as T;
  if (Array.isArray(value))
    return value.map((item) => normalize(item, origin)) as T;
  if (value instanceof Map)
    return new Map([...value].map(([k, v]) => [k, normalize(v, origin)])) as T;
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, normalize(v, origin)]),
    ) as T;
  return value;
}

/** Key order doesn't matter in JSON-LD, so blocks compare by this. */
function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (value && typeof value === "object")
    return `{${Object.keys(value)
      .sort()
      .map(
        (key) =>
          `${JSON.stringify(key)}:${canonicalJson((value as Record<string, unknown>)[key])}`,
      )
      .join(",")}}`;
  return JSON.stringify(value);
}

/** The paths where two JSON values differ, each with both sides. */
function jsonDiff(
  prod: unknown,
  local: unknown,
  path = "",
): [string, unknown, unknown][] {
  if (canonicalJson(prod) === canonicalJson(local)) return [];
  const bothObjects =
    prod && local && typeof prod === "object" && typeof local === "object";
  if (!bothObjects || Array.isArray(prod) !== Array.isArray(local))
    return [[path || "(root)", prod, local]];
  const keys = new Set([...Object.keys(prod), ...Object.keys(local)]);
  return [...keys].flatMap((key) =>
    jsonDiff(
      (prod as Record<string, unknown>)[key],
      (local as Record<string, unknown>)[key],
      Array.isArray(prod) ? `${path}[${key}]` : path ? `${path}.${key}` : key,
    ),
  );
}

const typeOf = (block: unknown) => {
  const data = block as {
    "@type"?: unknown;
    "@graph"?: { "@type"?: unknown }[];
  };
  return String(
    data["@type"] ??
      data["@graph"]?.map((node) => node["@type"]).join("+") ??
      "?",
  );
};

type Difference = { what: string; prod: unknown; local: unknown };

function compare(prod: Head, local: Head): Difference[] {
  const diffs: Difference[] = [];
  const same = (what: string, a: unknown, b: unknown) => {
    if (JSON.stringify(a) !== JSON.stringify(b))
      diffs.push({ what, prod: a, local: b });
  };
  same("status", prod.status, local.status);
  same("X-Robots-Tag header", prod.robotsHeader, local.robotsHeader);
  same("<html lang>", prod.html.lang, local.html.lang);
  same("<html dir>", prod.html.dir, local.html.dir);
  same("<title>", prod.title, local.title);
  for (const [label, a, b] of [
    ["meta", prod.meta, local.meta],
    ["link", prod.links, local.links],
  ] as const) {
    for (const key of new Set([...a.keys(), ...b.keys()])) {
      const one = (values?: string[]) =>
        values && values.length === 1 ? values[0] : values;
      same(
        `<${label} ${key}>`,
        one(a.get(key)) ?? "(missing)",
        one(b.get(key)) ?? "(missing)",
      );
    }
  }
  for (const error of local.jsonLdErrors)
    diffs.push({ what: "JSON-LD", prod: "(valid)", local: error });

  // pair blocks: identical ones drop out, the rest pair by @type
  const unmatched = [...local.jsonLd];
  const leftover: unknown[] = [];
  for (const block of prod.jsonLd) {
    const index = unmatched.findIndex(
      (other) => canonicalJson(other) === canonicalJson(block),
    );
    if (index >= 0) unmatched.splice(index, 1);
    else leftover.push(block);
  }
  for (const block of leftover) {
    const index = unmatched.findIndex(
      (other) => typeOf(other) === typeOf(block),
    );
    if (index < 0) {
      diffs.push({
        what: `JSON-LD ${typeOf(block)}`,
        prod: "(present)",
        local: "(missing)",
      });
      continue;
    }
    const [twin] = unmatched.splice(index, 1);
    for (const [path, a, b] of jsonDiff(block, twin))
      diffs.push({
        what: `JSON-LD ${typeOf(block)} ${path}`,
        prod: a ?? "(missing)",
        local: b ?? "(missing)",
      });
  }
  for (const block of unmatched)
    diffs.push({
      what: `JSON-LD ${typeOf(block)}`,
      prod: "(missing)",
      local: "(present)",
    });
  return diffs;
}

const show = (value: unknown) =>
  typeof value === "string" ? value : JSON.stringify(value);

async function main() {
  const args = process.argv.slice(2);
  const option = (name: string, fallback: string) => {
    const index = args.indexOf(name);
    if (index < 0) return fallback;
    const [, value] = args.splice(index, 2);
    return (value ?? fallback).replace(/\/+$/, "");
  };
  const prodOrigin = option("--prod", DEFAULT_PROD);
  const localOrigin = option("--local", DEFAULT_LOCAL);
  const all = args.includes("--all");
  const paths = args.filter((arg) => !arg.startsWith("--"));
  if (paths.length === 0) {
    console.error(
      "usage: bun scripts/seo-parity.ts <path>... [--local <origin>] [--prod <origin>] [--all]",
    );
    process.exit(2);
  }

  let failed = 0;
  for (const path of paths) {
    const [prod, local] = await Promise.all([
      readHead(prodOrigin, path, all).then((head) =>
        normalize(head, prodOrigin),
      ),
      readHead(localOrigin, path, all).then((head) =>
        normalize(head, localOrigin),
      ),
    ]);
    const diffs = compare(prod, local);
    const tags = [...local.meta.values(), ...local.links.values()].flat()
      .length;
    if (diffs.length === 0) {
      console.log(
        `PASS ${path}  (title, ${tags} meta and link tags, ${local.jsonLd.length} JSON-LD blocks)`,
      );
      continue;
    }
    failed++;
    console.log(
      `FAIL ${path}  ${diffs.length} difference${diffs.length === 1 ? "" : "s"}`,
    );
    for (const diff of diffs) {
      console.log(`  ${diff.what}`);
      console.log(`    prod:  ${show(diff.prod)}`);
      console.log(`    local: ${show(diff.local)}`);
    }
  }
  if (!all)
    console.log(
      `(not compared: ${[...IGNORED].join(", ")}; pass --all to include them)`,
    );
  process.exit(failed > 0 ? 1 : 0);
}

await main();
