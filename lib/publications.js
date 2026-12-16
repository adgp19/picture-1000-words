import { legacySlugs } from "./stories.js";

export function publicationCatalog(rows) {
  // Resolve in publication order so a later duplicate cannot change a shared URL.
  const taken = new Set(legacySlugs);
  return [...rows].sort((a,b) => a.number - b.number).map(row => {
    const entry = publication(row);
    if (legacySlugs.includes(entry.file)) return {...entry, slug: entry.file};
    const title = (row.originalTitle || entry.title).normalize("NFKD").replace(/\p{M}/gu, "")
      .toLowerCase().replace(/['’]/g, "").replace(/&/g, " and ")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "untitled";
    // Reserve every numbered alias, including those for future stories.
    const base = /^story-\d+$/.test(title) ? title + "-story" : title;
    let slug = base;
    for (let n = 2; taken.has(slug); n++) slug = base + "-" + n;
    taken.add(slug);
    return { ...entry, slug };
  });
}

export function publication(row) {
  const { fields: item, file, date, number, words } = row;
  return {
    file, number, date, words, title: item.title, author: item.author, category: item.category,
    alt: item.alt, image: "api/photographs/" + file + "-v" + (row.revision || 1), width: Number(item.width), height: Number(item.height),
    credit: {by: item.by, source: item.source, url: item.url, year: item.year},
    translations: item.language ? { [item.language]: item.translator } : {},
    translatedTitle: item.translatedTitle, translatedBody: item.translatedBody,
    body: item.body,
  };
}
