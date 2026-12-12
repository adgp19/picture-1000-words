"use client";

import { useRouter } from "next/navigation";
import { imagePath, getStoryNumber } from "@/lib/stories";
import { useStoryTranslation } from "@/contexts/useStoryTranslation";

export default function StoryCard({ entry, words }) {
  const router = useRouter();

  return (
    <button
      className="card"
      data-idx={getStoryNumber(entry) - 1}
      onClick={() => {
        router.push(`/stories/${entry.file}`);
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

      <b>{entry.title}</b>
      <em>by {entry.author}</em>
    </button>
  );
}