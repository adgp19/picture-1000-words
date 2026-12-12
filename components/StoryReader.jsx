"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/contexts/LanguageContext";
import { navigateTo } from "@/lib/navigation";
import { useStoryTranslation } from "@/contexts/useStoryTranslation";
import StoryReactions from "@/components/community/StoryReactions";
import {
  ENTRIES,
  imagePath,
  storyPath,
  wordCount,
} from "@/lib/stories";

export default function StoryReader({
  index,
  initialStory = null,
}) {
  const router = useRouter();
  const entry = ENTRIES[index];
  const translation = useStoryTranslation(entry);
  const { language } = useLanguage();

const hasHumanTranslation =
    Boolean(entry.translations?.[language]);

  const [story, setStory] = useState(initialStory);
  const [loading, setLoading] = useState(
    initialStory === null
  );

  useEffect(() => {
    if (initialStory !== null) return;
    let active = true;

    async function loadStory() {
      try {
        const response = await fetch(storyPath(entry));

        if (!response.ok) {
          throw new Error("Unable to load story");
        }

        const text = await response.text();

        if (active) {
          setStory(text.replace(/\r\n/g, "\n"));
        }
      } catch {
        if (active) {
          setStory(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadStory();

    return () => {
      active = false;
    };
  }, [entry, initialStory]);

  const credit = entry.credit;
  const displayStory = translation?.story ?? story;

  return (
    <section id="entry">
      <button
        className="back"
        id="back"
        onClick={() => {
            navigateTo(router, "/gallery", language);
        }}
      >
        ← Back to gallery
      </button>

      <figure>
        <img
          id="pic"
          src={imagePath(entry)}
          alt={entry.alt || entry.title}
        />

        <figcaption id="cap">
          {credit && (
            <>
              Photo: {credit.by}

              {credit.source && (
                <>
                  {" · "}
                  {credit.url ? (
                    <a
                      href={credit.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {credit.source}
                    </a>
                  ) : (
                    credit.source
                  )}
                </>
              )}

              {credit.year && ` (${credit.year})`}
            </>
          )}
        </figcaption>
      </figure>

      <div className="meta">
        <span id="num">
          No. {index + 1} ·{" "}
          {entry.category === "nonfiction"
            ? "Nonfiction"
            : "Fiction"}
        </span>

        <span id="wc">
          {story !== null &&
            `${wordCount(story).toLocaleString("en-US")} / 1,000 words`}
        </span>
      </div>

        <h2
            id="title"
            className={hasHumanTranslation ? "notranslate" : undefined}
            translate={hasHumanTranslation ? "no" : undefined}
            >
            {translation?.title ?? entry.title}
        </h2>

        <p className="byline" id="author">
            by {entry.author}

            {translation?.translator && (
                <> · translated by {translation.translator}</>
            )}
        </p>

        <article
            className={`story${hasHumanTranslation ? " notranslate" : ""}`}
            id="story"
            translate={hasHumanTranslation ? "no" : undefined}
            >
            {loading ? (
                <p>Loading story...</p>
            ) : displayStory === null ? (
                <p>Sorry, this story could not be loaded.</p>
            ) : (
                displayStory
                .trim()
                .split(/\n\s*\n/)
                .map((paragraph, i) => (
                    <p key={i}>{paragraph.trim()}</p>
                ))
            )}
        </article>
        <StoryReactions slug={entry.file} />

      <nav>
        <button
            id="prev"
            disabled={index === 0}
            onClick={() => {
                if (index > 0) {
                    navigateTo(router, `/stories/${ENTRIES[index - 1].file}`, language);
                }
            }}
        >
          ← Older
        </button>

        <button
            id="next"
            disabled={index === ENTRIES.length - 1}
            onClick={() => {
                if (index < ENTRIES.length - 1) {
                    navigateTo(router, `/stories/${ENTRIES[index + 1].file}`, language);
                }
            }}
        >
          Newer →
        </button>
      </nav>
    </section>
  );
}