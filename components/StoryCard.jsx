import { imagePath, getStoryNumber } from "@/lib/stories";

export default function StoryCard({ entry, words }) {
  return (
    <button
      className="card"
      data-idx={getStoryNumber(entry) - 1}
      onClick={() => {
        window.location.hash = `entry-${getStoryNumber(entry)}`;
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