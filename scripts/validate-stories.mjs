import assert from "node:assert/strict";
import { legacySlugs, wordCount } from "../lib/stories.js";
import { publicationCatalog } from "../lib/publications.js";
import "./check-photo-privacy.mjs";

const rows = legacySlugs.map((file, i) => ({file, number:i+1, fields:{title:"New title"}}));
rows.push({file:"story-12", number:12, originalTitle:"The Lights", fields:{title:"Edited title"}});
assert.deepEqual(publicationCatalog(rows).map(item=>item.slug), [...legacySlugs,"the-lights-2"]);


assert.equal(wordCount("  \n\t "), 0);
assert.equal(wordCount("  Don't\tbreak\nwell-known\u00a0words.  "), 4);
// Reproduce the three standalone tokens in The Prodigy without storing its text.
assert.equal(wordCount("word ".repeat(997) + "\u200b – –"), 1000);

for (const count of [0, 999, 1000, 1001]) {
  assert.equal(wordCount("\n" + "word\u00a0".repeat(count) + "\n"), count);
}
