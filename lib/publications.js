export function publication(row) {
  const { fields: item, file, date, number, words } = row;
  return {
    file, number, date, words, title: item.title, author: item.author, category: item.category,
    alt: item.alt, image: "api/photographs/" + file, width: Number(item.width), height: Number(item.height),
    credit: {by: item.by, source: item.source, url: item.url, year: item.year},
    translations: item.language ? { [item.language]: item.translator } : {},
    translatedTitle: item.translatedTitle, translatedBody: item.translatedBody,
    body: item.body,
  };
}
