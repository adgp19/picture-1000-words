"use client";

import Image from "next/image";
import { useCatalog } from "@/contexts/useCatalog";
import { useRouter } from "next/navigation";

import { useTranslation } from "@/contexts/useTranslation";
import { useStoryTranslation } from "@/contexts/useStoryTranslation";
import { navigateTo } from "@/lib/navigation";

import StoryReactions from "@/components/community/StoryReactions";

import {

  wordCount,
} from "@/lib/stories";


export default function StoryReader({
  publication,
  initialStory = null,
}) {
  const router = useRouter();
  const ENTRIES = useCatalog();
  const index = ENTRIES.findIndex(e => e.file === publication.file);
  const entry = publication;
  const photo = {src: "/" + entry.image, width: entry.width, height: entry.height};
  // Ashes to Ashes is the reference aspect ratio for the reader.
  const photoScale = Math.sqrt((1170 / 1078) * (photo.width / photo.height));

  const translation =
    useStoryTranslation(entry);

  const {
    t,
    language,
    direction,
  } = useTranslation();

  const hasHumanTranslation =
    Boolean(entry.translations?.[language]);

  const story = initialStory;
  const numberFormat =
    new Intl.NumberFormat(language);

  const yearFormat = new Intl.NumberFormat(language, {
    useGrouping: false,
  });

  const interfaceProps = {
    translate: "no",
    lang: language,
    dir: direction,
  };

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
          src={photo}
          style={{ "--photo-scale": photoScale }}
          sizes="(max-width: 680px) 88vw, 600px"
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
                ` (${yearFormat.format(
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
              entry.number ?? index + 1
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
                entry.words ?? wordCount(story)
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
        {displayStory === null ? (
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
          disabled={index <= 0}
          onClick={() => {
            if (index > 0) {
              navigateTo(
                router,
                `/stories/${ENTRIES[index - 1].slug ?? ENTRIES[index - 1].file}`,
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
          disabled={index < 0 || index >= ENTRIES.length - 1}
          onClick={() => {
            if (index < ENTRIES.length - 1) {
              navigateTo(
                router,
                `/stories/${ENTRIES[index + 1].slug ?? ENTRIES[index + 1].file}`,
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
