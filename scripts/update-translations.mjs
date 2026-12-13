import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const directory = path.join(
  process.cwd(),
  "lib",
  "i18n"
);

const inputFile = process.argv[2];

if (!inputFile) {
  throw new Error(
    "Provide a translation JSON file."
  );
}

const updates = JSON.parse(
  await readFile(inputFile, "utf8")
);

const languages = [
  "en", "es", "fr", "de", "it", "pt",
  "zh-CN", "ja", "ko", "ar", "hi", "ru"
];

for (const language of languages) {
  const additions = updates[language];

  if (!additions) {
    throw new Error(
      `Missing translations for ${language}`
    );
  }
}

for (const language of languages) {
  const file = path.join(
    directory,
    `${language}.js`
  );

  const source = await readFile(file, "utf8");

  const dictionaryModule = await import(
    `data:text/javascript;base64,${
      Buffer.from(source).toString("base64")
    }`
  );

  const dictionary = {
    ...dictionaryModule.default,
    ...updates[language],
  };

  await writeFile(
    file,
    `export default ${
      JSON.stringify(dictionary, null, 2)
    };\n`,
    "utf8"
  );

  console.log(`Updated ${language}.js`);
}

console.log("Translations updated successfully.");