import { Suspense } from "react";
import { notFound } from "next/navigation";
import {
  ENTRIES,
  getStory,
  getStoryNumber,
} from "@/lib/stories";

import { loadStoryText } from "@/lib/stories.server";

import Header from "@/components/Header";
import Footer from "@/components/Footer";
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
    authors: [{ name: entry.author }],
    openGraph: {
      title: entry.title,
      description: `A story by ${entry.author}.`,
      images: [`/${entry.image}`],
      type: "article",
    },
  };
}

export default function StoryPage({ params }) {
  return (
    <>
      <Header view="entry" />

      <main>
        <Suspense fallback={<p>Loading story...</p>}>
          <StoryContent params={params} />
        </Suspense>
      </main>

      <Footer />
    </>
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