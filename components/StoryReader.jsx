"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useStoryTranslation } from "@/contexts/useStoryTranslation";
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
            router.push("/gallery");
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
            className={translation ? "notranslate" : undefined}
            translate={translation ? "no" : undefined}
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
            className={`story${translation ? " notranslate" : ""}`}
            id="story"
            translate={translation ? "no" : undefined}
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

      <nav>
        <button
            id="prev"
            disabled={index === 0}
            onClick={() => {
                if (index > 0) {
                    router.push(`/stories/${ENTRIES[index - 1].file}`);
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
                    router.push(`/stories/${ENTRIES[index + 1].file}`);
                }
            }}
        >
          Newer →
        </button>
      </nav>
    </section>
  );
}