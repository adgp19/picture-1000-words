import assert from "node:assert/strict";
import { legacySlugs } from "../lib/stories.js";
import { publicationCatalog } from "../lib/publications.js";
import "./check-photo-privacy.mjs";

const rows = legacySlugs.map((file, i) => ({file, number:i+1, fields:{title:"New title"}}));
rows.push({file:"story-12", number:12, originalTitle:"The Lights", fields:{title:"Edited title"}});
assert.deepEqual(publicationCatalog(rows).map(item=>item.slug), [...legacySlugs,"the-lights-2"]);
