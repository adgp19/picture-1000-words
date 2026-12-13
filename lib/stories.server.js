import { readFile } from "node:fs/promises";
import path from "node:path";
import { ENTRIES, wordCount } from "./stories";

export async function loadStoryText(entry) {
  "use cache";

  const filePath = path.join(
    process.cwd(),
    "public",
    "stories",
    `${entry.file}.txt`
  );

  const text = await readFile(filePath, "utf8");

  return text.replace(/\r\n/g, "\n");
}

export async function loadStoryCounts() {
  "use cache";
  return Object.fromEntries(await Promise.all(ENTRIES.map(async entry => [
    entry.file, wordCount(await loadStoryText(entry)),
  ])));
}
