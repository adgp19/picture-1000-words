"use client";

import Image from "next/image";
import SiteLink from "@/components/SiteLink";

import {
  imagePath,
  getStoryNumber,
} from "@/lib/stories";

import { useStoryTranslation } from "@/contexts/useStoryTranslation";
import { useTranslation } from "@/contexts/useTranslation";

export default function StoryCard({
  entry,
  words,
  eager = false,
  stats,
  liked = false,
  statsLoading = false,
  statsError = "",
}) {
  const translation = useStoryTranslation(entry);

  const {
    t,
    language,
    direction,
  } = useTranslation();

  const totalLikes = stats?.likes ?? 0;
  const ratingCount = stats?.count ?? 0;
  const averageRating = stats?.avg ?? null;

  const numberFormat = new Intl.NumberFormat(
    language
  );

  const ratingFormat = new Intl.NumberFormat(
    language,
    {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }
  );

  return (
    <SiteLink
      href={`/stories/${entry.slug ?? entry.file}`}
      prefetch={false}
      className="card notranslate"
      translate="no"
      lang={language}
      dir={direction}
      data-category={entry.category}
      data-idx={getStoryNumber(entry) - 1}
    >
      <span className="card-photo">
        <Image
          src={imagePath(entry)}
          alt={entry.alt || entry.title}
          fill
          sizes="(max-width: 600px) 76vw, (max-width: 1000px) 42vw, 380px"
          loading={eager ? "eager" : "lazy"}
        />
      </span>

      <small>
        {t(`gallery.${entry.category}`)} ·{" "}
        {t("card.number", {
          number: numberFormat.format(
            getStoryNumber(entry)
          ),
        })}

        {" · "}

        {words === undefined
          ? t("card.loading")
          : t("card.words", {
              count: numberFormat.format(words),
            })}
      </small>

      <b dir="auto">
        {translation?.title ?? entry.title}
      </b>

      <em>
        {t("card.author", {
          author: entry.author,
        })}
      </em>

      <div
        className="cstats notranslate"
        translate="no"
      >
        {statsLoading ? (
          t("card.loadingStats")
        ) : statsError ? (
          t("card.statsError")
        ) : (
          <>
            {ratingCount > 0 &&
            averageRating !== null
              ? `★ ${ratingFormat.format(
                  averageRating
                )} (${numberFormat.format(
                  ratingCount
                )})`
              : `☆ ${t("card.noRatings")}`}

            {" · "}
            <span className="card-likes">
              {liked ? "♥" : "♡"}{" "}
              {numberFormat.format(totalLikes)}
            </span>
          </>
        )}
      </div>
    </SiteLink>
  );
}
