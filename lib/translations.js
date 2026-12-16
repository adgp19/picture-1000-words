export async function getTranslation(entry, language) {
  if (language === "en" || !entry.translations?.[language]) return null;
  return { title:entry.translatedTitle, story:entry.translatedBody, translator:entry.translations[language] };
}
