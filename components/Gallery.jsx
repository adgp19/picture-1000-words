"use client";

import { useEffect, useState } from "react";
import { ENTRIES, storyPath, wordCount } from "@/lib/stories";
import StoryCard from "@/components/StoryCard";
import { useGalleryStats } from "@/contexts/useGalleryStats";

export default function Gallery() {
  const [counts, setCounts] = useState({});
  const {
  stats,
  likedStories,
  loading: statsLoading,
  error: statsError,
} = useGalleryStats();

  useEffect(() => {
    let active = true;

    async function loadWordCounts() {
      const results = await Promise.all(
        ENTRIES.map(async entry => {
          try {
            const response = await fetch(storyPath(entry));

            if (!response.ok) {
              throw new Error("Story could not be loaded");
            }

            const text = await response.text();

            return [entry.file, wordCount(text)];
          } catch {
            return [entry.file, 0];
          }
        })
      );

      if (active) {
        setCounts(Object.fromEntries(results));
      }
    }

    loadWordCounts();

    return () => {
      active = false;
    };
  }, []);

  function renderCategory(category) {
    const entries = ENTRIES
      .filter(entry => entry.category === category)
      .reverse();

    if (entries.length === 0) {
      return <p className="empty">Nothing here yet.</p>;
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
      <h2 style={{ textAlign: "center" }}>Gallery</h2>

      <p className="lead" id="count">
        {ENTRIES.length}{" "}
        {ENTRIES.length === 1 ? "story" : "stories"} so far
      </p>

      <h3 className="shead">Fiction</h3>

      <div className="grid" id="grid-fiction">
        {renderCategory("fiction")}
      </div>

      <h3 className="shead">Nonfiction</h3>

      <div className="grid" id="grid-nonfiction">
        {renderCategory("nonfiction")}
      </div>
    </section>
  );
}