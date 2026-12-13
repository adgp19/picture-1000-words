import { Suspense } from "react";
import { notFound } from "next/navigation";
import {
  ENTRIES,
  getStory,
  getStoryNumber,
} from "@/lib/stories";

import { loadStoryText } from "@/lib/stories.server";

import StoryReader from "@/components/StoryReader";

export function generateStaticParams() {
  return ENTRIES.map(entry => ({
    slug: entry.file,
  }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const entry = getStory(slug);

  if (!entry) {
    return { title: "Story Not Found" };
  }

  return {
    title: `${entry.title} | A Picture Is Worth 1000 Words`,
    description: `${entry.title}, a story by ${entry.author}.`,
    alternates: { canonical: `/stories/${entry.file}` },
    twitter: { card: "summary_large_image", title: entry.title, description: `A story by ${entry.author}.`, images: [`/${entry.image}`] },
    authors: [{ name: entry.author }],
    openGraph: {
      title: entry.title,
      description: `A story by ${entry.author}.`,
      images: [`/${entry.image}`],
      type: "article",
      siteName: "A Picture Is Worth 1000 Words",
      url: `/stories/${entry.file}`,
    },
  };
}

export default function StoryPage({ params }) {
  return (
    <Suspense fallback={<p>Loading story...</p>}>
      <StoryContent params={params} />
    </Suspense>
  );
}

async function StoryContent({ params }) {
  const { slug } = await params;
  const entry = getStory(slug);

  if (!entry) {
    notFound();
  }

  const index = getStoryNumber(entry) - 1;
  const story = await loadStoryText(entry);

  return (
    <StoryReader
      key={entry.file}
      index={index}
      initialStory={story}
    />
  );
}