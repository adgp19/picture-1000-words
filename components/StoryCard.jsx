"use client";

import { useRouter } from "next/navigation";
import { imagePath, getStoryNumber } from "@/lib/stories";
import { useStoryTranslation } from "@/contexts/useStoryTranslation";
import { useLanguage } from "@/contexts/LanguageContext";
import { navigateTo } from "@/lib/navigation";

export default function StoryCard({ entry, words }) {
  const router = useRouter();
  const translation = useStoryTranslation(entry);
  const { language } = useLanguage();

const hasHumanTranslation =
  Boolean(entry.translations?.[language]);

  return (
    <button
      className="card"
      data-idx={getStoryNumber(entry) - 1}
      onClick={() => {
        navigateTo(
          router,
          `/stories/${entry.file}`,
          language
        );
      }}
    >
      <img
        src={imagePath(entry)}
        alt={entry.alt || entry.title}
        loading="lazy"
      />

      <small>
        No. {getStoryNumber(entry)} ·{" "}
        {words === undefined
          ? "Loading..."
          : words.toLocaleString("en-US") + " words"}
      </small>

      <b
        className={hasHumanTranslation ? "notranslate" : undefined}
        translate={hasHumanTranslation ? "no" : undefined}
      >
        {translation?.title ?? entry.title}
      </b>
      <em>by {entry.author}</em>
    </button>
  );
}