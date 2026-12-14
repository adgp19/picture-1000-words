import "./check-photo-privacy.mjs";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { ENTRIES } from "../lib/stories.js";

const seen = new Set();
const nonempty = value => typeof value === "string" && value.trim().length > 0;
function checkFile(path) {
  const url = new URL("../public/" + path, import.meta.url);
  const stat = statSync(url);
  assert.ok(stat.isFile() && stat.size > 0, path);
  return url;
}
assert.ok(ENTRIES.length > 0, "Empty catalog");
for (const entry of ENTRIES) {
  const slug = entry.file;
  assert.match(slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  assert.ok(!seen.has(slug), "Duplicate slug: " + slug);
  seen.add(slug);
  for (const key of ["title", "author", "alt"]) {
    assert.ok(nonempty(entry[key]), slug + ": missing " + key);
  }
  assert.ok(["fiction", "nonfiction"].includes(entry.category), slug + ": category");
  assert.ok(nonempty(entry.credit?.by) && nonempty(entry.credit?.source), slug + ": photo credit");
  assert.match(entry.image, /^images\/[a-zA-Z0-9_-]+\.(?:jpe?g|png|webp|avif)$/i);
  checkFile(entry.image);
  assert.ok(nonempty(readFileSync(checkFile("stories/" + slug + ".txt"), "utf8")), slug + ": empty text");
  for (const [language, translator] of Object.entries(entry.translations ?? {})) {
    assert.match(language, /^[a-z]{2,3}(?:-[A-Z]{2})?$/);
    assert.ok(nonempty(translator), slug + ": translator");
    const text = readFileSync(checkFile("translations/" + language + "/" + slug + ".txt"), "utf8").trim();
    assert.ok(text.split(/\r?\n/).filter(nonempty).length >= 2, slug + ": translation needs title and body");
  }
}
console.log("PASS story content:", ENTRIES.length, "entries");
