import { readFile } from "node:fs/promises";
import path from "node:path";

const languages = [
  "en",
  "es",
  "fr",
  "de",
  "it",
  "pt",
  "zh-CN",
  "ja",
  "ko",
  "ar",
  "hi",
  "ru",
];

const directory = path.join(
  process.cwd(),
  "lib",
  "i18n"
);

async function loadDictionary(language) {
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

  return dictionaryModule.default;
}

function getPlaceholders(message) {
  return Array.from(
    message.matchAll(/\{(\w+)\}/g),
    match => match[1]
  ).sort();
}

function samePlaceholders(first, second) {
  return (
    JSON.stringify(getPlaceholders(first)) ===
    JSON.stringify(getPlaceholders(second))
  );
}

async function validate() {
  const english = await loadDictionary("en");
  const expectedKeys = Object.keys(english).sort();

  let totalErrors = 0;

  console.log("\nTranslation validation");
  console.log("======================");
  console.log(
    `Reference keys: ${expectedKeys.length}`
  );
  console.log(
    `Supported languages: ${languages.length}\n`
  );

  for (const language of languages) {
    const dictionary =
      await loadDictionary(language);

    const actualKeys = Object.keys(dictionary);
    const errors = [];

    for (const key of expectedKeys) {
      if (!Object.hasOwn(dictionary, key)) {
        errors.push(`Missing key: ${key}`);
        continue;
      }

      const value = dictionary[key];

      if (
        typeof value !== "string" ||
        !value.trim()
      ) {
        errors.push(
          `Invalid or empty translation: ${key}`
        );
        continue;
      }

      if (
        typeof english[key] === "string" &&
        !samePlaceholders(english[key], value)
      ) {
        errors.push(
          `Placeholder mismatch: ${key}`
        );

        errors.push(
          `  Expected: ${
            getPlaceholders(english[key]).join(", ")
          }`
        );

        errors.push(
          `  Found: ${
            getPlaceholders(value).join(", ")
          }`
        );
      }
    }

    for (const key of actualKeys) {
      if (!Object.hasOwn(english, key)) {
        errors.push(`Unexpected key: ${key}`);
      }
    }

    if (errors.length === 0) {
      console.log(
        `PASS ${language.padEnd(6)} ` +
        `${actualKeys.length} keys`
      );
    } else {
      console.log(`FAIL ${language}`);

      for (const error of errors) {
        console.log(`  ${error}`);
      }

      totalErrors += errors.length;
    }
  }

  console.log("\n======================");

  if (totalErrors > 0) {
    console.error(
      "Translation validation failed."
    );

    process.exitCode = 1;
  } else {
    console.log(
      "All translation dictionaries passed."
    );

    console.log(
      `Total translation entries: ${
        expectedKeys.length * languages.length
      }`
    );
  }
}

validate().catch(error => {
  console.error(error);
  process.exitCode = 1;
});