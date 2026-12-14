import { translationPath } from "@/lib/stories";

const translationCache = new Map();

export async function getTranslation(entry, language) {
  if (
    language === "en" ||
    !entry.translations?.[language]
  ) {
    return null;
  }

  if (entry.number) return {
    title: entry.translatedTitle, story: entry.translatedBody,
    translator: entry.translations[language],
  };
  const path = translationPath(entry, language);

  if (translationCache.has(path)) {
    return translationCache.get(path);
  }

  try {
    const response = await fetch(path);

    if (!response.ok) return null;

    const raw = (await response.text())
      .replace(/\r\n/g, "\n")
      .trim();

    if (!raw) return null;

    const lines = raw.split("\n");
    const title = lines.shift().trim();
    const story = lines.join("\n").trim();

    if (!title || !story) return null;

    const translation = {
      title,
      story,
      translator: entry.translations[language],
    };

    translationCache.set(path, translation);

    return translation;
  } catch {
    return null;
  }
}
