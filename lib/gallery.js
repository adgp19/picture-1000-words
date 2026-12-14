import { ENTRIES } from "@/lib/stories";

export const SORT_OPTIONS = [
  { value: "new", label: "Newest first" },
  { value: "old", label: "Oldest first" },
  { value: "rated", label: "Highest rated" },
  { value: "liked", label: "Most liked" },
  { value: "title", label: "Title A to Z" },
];

export const CATEGORY_OPTIONS = [
  { value: "all", label: "All stories" },
  { value: "fiction", label: "Fiction" },
  { value: "nonfiction", label: "Nonfiction" },
];

function normalizeText(value = "") {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim();
}

function ratingScore(stat) {
  const count = stat?.count ?? 0;
  const average = stat?.avg ?? 0;

  const minimum = 3;
  const prior = 3.5;

  if (!count) return -1;

  return (
    (count * average + minimum * prior) /
    (count + minimum)
  );
}

function dateKey(entry) {
  const date = entry.date
    ? Date.parse(entry.date)
    : NaN;

  if (!Number.isNaN(date)) {
    return date;
  }

  return ENTRIES.indexOf(entry) * 86400000;
}

export function filterAndSortStories({
  catalog = ENTRIES,
  query = "",
  category = "all",
  sort = "new",
  stats = {},
  translatedTitles = {},
  language = "en",
} = {}) {
  const search = normalizeText(query);

  const entries = catalog.filter(entry => {
    if (
      category !== "all" &&
      entry.category !== category
    ) {
      return false;
    }

    const translatedTitle =
      translatedTitles[entry.file] ?? "";

    const searchableText = normalizeText(
      `${entry.title} ${translatedTitle} ${entry.author}`
    );

    return searchableText.includes(search);
  });

  return entries.sort((a, b) => {
    const statA = stats[a.file];
    const statB = stats[b.file];

    const newestFirst = dateKey(b) - dateKey(a);

    switch (sort) {
      case "old":
        return dateKey(a) - dateKey(b);

      case "rated":
        return (
          ratingScore(statB) - ratingScore(statA) ||
          (statB?.count ?? 0) - (statA?.count ?? 0) ||
          newestFirst
        );

      case "liked":
        return (
          (statB?.likes ?? 0) - (statA?.likes ?? 0) ||
          newestFirst
        );

      case "title": {
        const titleA =
          translatedTitles[a.file] ?? a.title;

        const titleB =
          translatedTitles[b.file] ?? b.title;

        return titleA.localeCompare(
          titleB,
          language,
          { sensitivity: "base" }
        );
      }

      case "new":
      default:
        return newestFirst;
    }
  });
}
