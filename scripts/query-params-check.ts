// Self-check for src/lib/query-params.ts: `bun scripts/query-params-check.ts` exits non-zero on a regression.
import assert from "node:assert/strict";
import {
  arrayOf,
  boolean,
  integer,
  oneOf,
  parseQuery,
  sortBy,
  string,
  writeQuery,
} from "../src/lib/query-params.ts";

const schema = {
  q: string.default(""),
  page: integer.default(1),
  role: oneOf(["user", "admin"]),
  brands: arrayOf(integer),
  open: boolean.default(false),
};

assert.deepEqual(parseQuery(schema, new URLSearchParams("")), {
  q: "",
  page: 1,
  role: null,
  brands: null,
  open: false,
});
assert.deepEqual(
  parseQuery(
    schema,
    new URLSearchParams("q=iem&page=3&role=admin&brands=4,x,9&open=true"),
  ),
  { q: "iem", page: 3, role: "admin", brands: [4, 9], open: true },
);
// junk falls back to the default
assert.deepEqual(
  parseQuery(schema, new URLSearchParams("page=2.5&role=owner&brands=x")),
  { q: "", page: 1, role: null, brands: null, open: false },
);

const query = new URLSearchParams("q=old&page=4&keep=me");
writeQuery(schema, query, { q: "", page: 2, brands: [1, 2], open: false });
assert.equal(query.toString(), "keep=me&page=2&brands=1%2C2");
writeQuery(schema, query, { page: null, brands: [] });
assert.equal(query.toString(), "keep=me");

const sort = sortBy(["name", "productCount"]);
assert.deepEqual(sort.parse("name.desc"), { id: "name", desc: true });
assert.equal(sort.parse("slug.asc"), null);
assert.equal(sort.parse("name"), null);
assert.equal(
  sort.serialize({ id: "productCount", desc: false }),
  "productCount.asc",
);

console.log("query-params: ok");
