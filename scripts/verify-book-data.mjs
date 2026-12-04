import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const rows = JSON.parse(readFileSync(new URL("../src/data/published-book.json", import.meta.url), "utf8"));
const ids = new Set();
for (const row of rows) {
  assert.ok(typeof row.id === "string" && row.id && !/[/?#]/.test(row.id) && !ids.has(row.id), "Invalid or duplicate catalog ID: " + row.id);
  ids.add(row.id);
  assert.ok(row.name?.trim() && row.description?.trim() && ["sativa", "indica", "hybrid"].includes(row.type), row.id);
  for (const tags of [row.effects, row.flavors]) assert.ok(Array.isArray(tags) && tags.every(t => typeof t === "string" && t.trim()), row.id);
}
assert.ok(ids.size >= 3123, "The published Book snapshot is incomplete");
for (const id of ["gelato", "og-kush", "piña-colada"]) assert.ok(ids.has(id), id);
console.log("Local Book OK:", ids.size, "published IDs;", new Set(rows.map(r => r.name.toLowerCase())).size, "distinct names. No database connection used.");
