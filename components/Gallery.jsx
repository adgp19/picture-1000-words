"use client";

import { useEffect, useState } from "react";

import {
  ENTRIES,
  storyPath,
  wordCount,
} from "@/lib/stories";

import {
  SORT_OPTIONS,
  CATEGORY_OPTIONS,
  filterAndSortStories,
} from "@/lib/gallery";

import { getTranslation } from "@/lib/translations";
import { useTranslation } from "@/contexts/useTranslation";
import { useGalleryStats } from "@/contexts/useGalleryStats";

import StoryCard from "@/components/StoryCard";

export default function Gallery() {
  const [counts, setCounts] = useState({});

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("new");

  const [translationResult, setTranslationResult] =
    useState(null);

  const {
    t,
    language,
    direction,
  } = useTranslation();

  const {
    stats,
    likedStories,
    loading: statsLoading,
    error: statsError,
  } = useGalleryStats();

  const numberFormat = new Intl.NumberFormat(
    language
  );

  // Load original story word counts.

  useEffect(() => {
    let active = true;

    async function loadWordCounts() {
      const results = await Promise.all(
        ENTRIES.map(async entry => {
          try {
            const response = await fetch(
              storyPath(entry)
            );

            if (!response.ok) {
              throw new Error(
                "Story could not be loaded"
              );
            }

            const text = await response.text();

            return [
              entry.file,
              wordCount(text),
            ];
          } catch {
            return [entry.file, 0];
          }
        })
      );

      if (active) {
        setCounts(
          Object.fromEntries(results)
        );
      }
    }

    loadWordCounts();

    return () => {
      active = false;
    };
  }, []);

  // Load available human-translated titles.

  useEffect(() => {
    if (language === "en") return;

    let active = true;

    async function loadTranslatedTitles() {
      const results = await Promise.all(
        ENTRIES.map(async entry => {
          const translation =
            await getTranslation(entry, language);

          return [
            entry.file,
            translation?.title ?? entry.title,
          ];
        })
      );

      if (active) {
        setTranslationResult({
          language,
          titles: Object.fromEntries(results),
        });
      }
    }

    loadTranslatedTitles();

    return () => {
      active = false;
    };
  }, [language]);

  // Apply search, category and sorting options.

  const translatedTitles =
    translationResult?.language === language
      ? translationResult.titles
      : {};

  const visibleEntries = filterAndSortStories({
    query,
    category,
    sort,
    stats,
    translatedTitles,
    language,
  });

  const hasFilters =
    query !== "" ||
    category !== "all" ||
    sort !== "new";

  function clearFilters() {
    setQuery("");
    setCategory("all");
    setSort("new");
  }

  function renderCategory(storyCategory) {
    const entries = visibleEntries.filter(
      entry => entry.category === storyCategory
    );

    const categoryExists = ENTRIES.some(
      entry => entry.category === storyCategory
    );

    if (entries.length === 0) {
      return (
        <p className="empty">
          {categoryExists
            ? t("gallery.noMatch")
            : t("gallery.empty")}
        </p>
      );
    }

    return entries.map(entry => (
      <StoryCard
        key={entry.file}
        entry={entry}
        words={counts[entry.file]}
        stats={stats[entry.file]}
        liked={likedStories.has(entry.file)}
        statsLoading={statsLoading}
        statsError={statsError}
      />
    ));
  }

  return (
    <section id="gallery">
      <h2 style={{ textAlign: "center" }}>
        Gallery
      </h2>

      <div
        className="gallery-dynamic notranslate"
        translate="no"
        lang={language}
        dir={direction}
      >
        <p
          className="lead"
          id="count"
          aria-live="polite"
        >
          {query.trim() || category !== "all"
            ? t("gallery.matches", {
                count: numberFormat.format(
                  visibleEntries.length
                ),
                total: numberFormat.format(
                  ENTRIES.length
                ),
              })
            : t("gallery.total", {
                count: numberFormat.format(
                  ENTRIES.length
                ),
              })}
        </p>

        <div className="gallery-toolbar">

          <div className="gallery-search">
            <label htmlFor="gsearch">
              {t("gallery.search")}
            </label>

            <input
              id="gsearch"
              type="search"
              dir="auto"
              placeholder={t(
                "gallery.placeholder"
              )}
              value={query}
              onChange={event =>
                setQuery(event.target.value)
              }
            />
          </div>

          <div className="gallery-control">
            <label htmlFor="gcategory">
              {t("gallery.category")}
            </label>

            <select
              id="gcategory"
              value={category}
              onChange={event =>
                setCategory(event.target.value)
              }
            >
              {CATEGORY_OPTIONS.map(option => (
                <option
                  key={option.value}
                  value={option.value}
                >
                  {t(
                    `gallery.${option.value}`
                  )}
                </option>
              ))}
            </select>
          </div>

          <div className="gallery-control">
            <label htmlFor="gsort">
              {t("gallery.sort")}
            </label>

            <select
              id="gsort"
              value={sort}
              onChange={event =>
                setSort(event.target.value)
              }
            >
              {SORT_OPTIONS.map(option => (
                <option
                  key={option.value}
                  value={option.value}
                  disabled={
                    (statsLoading ||
                      Boolean(statsError)) &&
                    (
                      option.value === "rated" ||
                      option.value === "liked"
                    )
                  }
                >
                  {t(
                    `gallery.${option.value}`
                  )}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            className="gallery-clear"
            onClick={clearFilters}
            disabled={!hasFilters}
          >
            {t("gallery.clear")}
          </button>

        </div>

        {statsLoading && (
          <p className="rx-note">
            {t("gallery.loadingStats")}
          </p>
        )}

        {statsError && (
          <p className="rx-note">
            {t("gallery.statsError")}
          </p>
        )}

        {category !== "nonfiction" && (
          <>
            <h3 className="shead">
              {t("gallery.fiction")}
            </h3>

            <div
              className="grid"
              id="grid-fiction"
            >
              {renderCategory("fiction")}
            </div>
          </>
        )}

        {category !== "fiction" && (
          <>
            <h3 className="shead">
              {t("gallery.nonfiction")}
            </h3>

            <div
              className="grid"
              id="grid-nonfiction"
            >
              {renderCategory("nonfiction")}
            </div>
          </>
        )}

      </div>
    </section>
  );
}