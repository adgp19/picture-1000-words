import { readFile } from "node:fs/promises";
import path from "node:path";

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