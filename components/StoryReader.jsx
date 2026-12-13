"use client";

import Image from "next/image";
import photo0 from "@/public/images/aurora.jpg";
import photo1 from "@/public/images/subway.jpg";
import photo2 from "@/public/images/sunset-by-the-sea.jpg";
import photo3 from "@/public/images/hotel.jpg";
import photo4 from "@/public/images/angel.jpg";
import photo5 from "@/public/images/monument.jpg";
import photo6 from "@/public/images/burn.jpg";
import photo7 from "@/public/images/horse.jpg";
import photo8 from "@/public/images/blur.jpg";
import photo9 from "@/public/images/bison.jpg";
import photo10 from "@/public/images/tvs.jpg";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { useTranslation } from "@/contexts/useTranslation";
import { useStoryTranslation } from "@/contexts/useStoryTranslation";
import { navigateTo } from "@/lib/navigation";

import StoryReactions from "@/components/community/StoryReactions";

import {
  ENTRIES,
  storyPath,
  wordCount,
} from "@/lib/stories";

const photos = {
  "images/aurora.jpg": photo0,
  "images/subway.jpg": photo1,
  "images/sunset-by-the-sea.jpg": photo2,
  "images/hotel.jpg": photo3,
  "images/angel.jpg": photo4,
  "images/monument.jpg": photo5,
  "images/burn.jpg": photo6,
  "images/horse.jpg": photo7,
  "images/blur.jpg": photo8,
  "images/bison.jpg": photo9,
  "images/tvs.jpg": photo10,
};

export default function StoryReader({
  index,
  initialStory = null,
}) {
  const router = useRouter();
  const entry = ENTRIES[index];

  const translation =
    useStoryTranslation(entry);

  const {
    t,
    language,
    direction,
  } = useTranslation();

  const hasHumanTranslation =
    Boolean(entry.translations?.[language]);

  const [story, setStory] =
    useState(initialStory);

  const [loading, setLoading] =
    useState(initialStory === null);

  const numberFormat =
    new Intl.NumberFormat(language);

  const interfaceProps = {
    translate: "no",
    lang: language,
    dir: direction,
  };

  useEffect(() => {
    if (initialStory !== null) return;

    let active = true;

    async function loadStory() {
      try {
        const response = await fetch(
          storyPath(entry)
        );

        if (!response.ok) {
          throw new Error(
            "Unable to load story"
          );
        }

        const text = await response.text();

        if (active) {
          setStory(
            text.replace(/\r\n/g, "\n")
          );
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

  const displayStory =
    translation?.story ?? story;

  return (
    <section id="entry">
      <button
        className="back notranslate"
        id="back"
        {...interfaceProps}
        onClick={() => {
          navigateTo(
            router,
            "/gallery",
            language
          );
        }}
      >
        {direction === "rtl" ? "→" : "←"}{" "}
        {t("reader.back")}
      </button>

      <figure>
        <Image
          id="pic"
          src={photos[entry.image]}
          sizes="(max-width: 760px) calc(100vw - 64px), 686px"
          loading="eager"
          fetchPriority="high"
          alt={entry.alt || entry.title}
        />

        <figcaption
          id="cap"
          className="notranslate"
          {...interfaceProps}
        >
          {credit && (
            <>
              {t("reader.photo", {
                name: credit.by,
              })}

              {credit.source && (
                <>
                  {" · "}

                  {credit.url ? (
                    <a
                      href={credit.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <bdi>{credit.source}</bdi>
                    </a>
                  ) : (
                    <bdi>{credit.source}</bdi>
                  )}
                </>
              )}

              {credit.year &&
                ` (${numberFormat.format(
                  credit.year
                )})`}
            </>
          )}
        </figcaption>
      </figure>

      <div
        className="meta notranslate"
        {...interfaceProps}
      >
        <span id="num">
          {t("card.number", {
            number: numberFormat.format(
              index + 1
            ),
          })}

          {" · "}

          {t(
            entry.category === "nonfiction"
              ? "gallery.nonfiction"
              : "gallery.fiction"
          )}
        </span>

        <span id="wc">
          {story !== null &&
            t("reader.words", {
              count: numberFormat.format(
                wordCount(story)
              ),
              target: numberFormat.format(1000),
            })}
        </span>
      </div>

      <h2
        id="title"
        className={
          hasHumanTranslation
            ? "notranslate"
            : undefined
        }
        translate={
          hasHumanTranslation
            ? "no"
            : undefined
        }
        lang={
          hasHumanTranslation
            ? translation
              ? language
              : "en"
            : undefined
        }
        dir="auto"
      >
        {translation?.title ?? entry.title}
      </h2>

      <p
        className="byline notranslate"
        id="author"
        {...interfaceProps}
      >
        {t("card.author", {
          author: entry.author,
        })}

        {translation?.translator && (
          <>
            {" · "}

            {t("reader.translator", {
              name: translation.translator,
            })}
          </>
        )}
      </p>

      <article
        className={`story${
          hasHumanTranslation
            ? " notranslate"
            : ""
        }`}
        id="story"
        translate={
          hasHumanTranslation
            ? "no"
            : undefined
        }
        lang={
          hasHumanTranslation
            ? translation
              ? language
              : "en"
            : undefined
        }
        dir="auto"
      >
        {loading ? (
          <p
            className="notranslate"
            {...interfaceProps}
          >
            {t("reader.loading")}
          </p>
        ) : displayStory === null ? (
          <p
            className="notranslate"
            {...interfaceProps}
          >
            {t("reader.error")}
          </p>
        ) : (
          displayStory
            .trim()
            .split(/\n\s*\n/)
            .map((paragraph, i) => (
              <p key={i} dir="auto">
                {paragraph.trim()}
              </p>
            ))
        )}
      </article>

      <StoryReactions slug={entry.file} />

      <nav
        className="notranslate"
        {...interfaceProps}
      >
        <button
          id="prev"
          disabled={index === 0}
          onClick={() => {
            if (index > 0) {
              navigateTo(
                router,
                `/stories/${ENTRIES[index - 1].file}`,
                language
              );
            }
          }}
        >
          {direction === "rtl" ? "→" : "←"}{" "}
          {t("reader.older")}
        </button>

        <button
          id="next"
          disabled={index === ENTRIES.length - 1}
          onClick={() => {
            if (index < ENTRIES.length - 1) {
              navigateTo(
                router,
                `/stories/${ENTRIES[index + 1].file}`,
                language
              );
            }
          }}
        >
          {t("reader.newer")}{" "}
          {direction === "rtl" ? "←" : "→"}
        </button>
      </nav>
    </section>
  );
}