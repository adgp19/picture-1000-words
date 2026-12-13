import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();

const directories = [
  "app",
  "components",
  "contexts",
  "lib",
];

const extensions = new Set([
  ".js",
  ".jsx",
  ".ts",
  ".tsx",
]);

const source = await readFile(
  path.join(root, "lib", "i18n", "en.js"),
  "utf8"
);

const dictionaryModule = await import(
  `data:text/javascript;base64,${
    Buffer.from(source).toString("base64")
  }`
);

const dictionary = dictionaryModule.default;
const availableKeys = new Set(
  Object.keys(dictionary)
);

const usedKeys = new Set();
const missingKeys = [];
let scannedFiles = 0;

async function scanDirectory(directory) {
  const entries = await readdir(directory, {
    withFileTypes: true,
  });

  for (const entry of entries) {
    const fullPath = path.join(
      directory,
      entry.name
    );

    if (entry.isDirectory()) {
      if (entry.name === "i18n") continue;

      await scanDirectory(fullPath);
      continue;
    }

    if (
      !extensions.has(
        path.extname(entry.name)
      )
    ) {
      continue;
    }

    await scanFile(fullPath);
  }
}

async function scanFile(file) {
  const content = await readFile(file, "utf8");

  scannedFiles++;

  const pattern =
    /\bt\s*\(\s*["']([a-zA-Z][\w.-]*)["']/g;

  for (const match of content.matchAll(pattern)) {
    const key = match[1];

    usedKeys.add(key);

    if (!availableKeys.has(key)) {
      const line = content
        .slice(0, match.index)
        .split("\n").length;

      missingKeys.push({
        key,
        file: path.relative(root, file),
        line,
      });
    }
  }
}

for (const directory of directories) {
  await scanDirectory(
    path.join(root, directory)
  );
}

console.log("\nTranslation usage validation");
console.log("============================");
console.log(`Files scanned: ${scannedFiles}`);
console.log(
  `Available translation keys: ${availableKeys.size}`
);
console.log(
  `Directly referenced keys: ${usedKeys.size}`
);

if (missingKeys.length > 0) {
  console.error("\nMissing translation keys:");

  for (const item of missingKeys) {
    console.error(
      `${item.file}:${item.line} — ${item.key}`
    );
  }

  process.exitCode = 1;
} else {
  console.log(
    "\nAll directly referenced translation keys are valid."
  );
}

console.log(
  "\nNote: Dynamically constructed keys require manual testing."
);