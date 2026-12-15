import { published } from "@/lib/publications.server";
import { Suspense } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import {
  ENTRIES,
  getStory,
  getStoryNumber,
} from "@/lib/stories";

import { loadStoryText } from "@/lib/stories.server";

import JsonLd from "@/components/JsonLd";
import StoryReader from "@/components/StoryReader";

export function generateStaticParams() {
  return ENTRIES.map(entry => ({
    slug: entry.file,
  }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const entry = getStory(slug) ?? await published(slug, "story");

  if (!entry) {
    return { title: "Story Not Found" };
  }

  return {
    title: `${entry.title} | A Picture Is Worth 1000 Words`,
    description: `${entry.title}, a story by ${entry.author}.`,
    alternates: { canonical: `/stories/${entry.slug ?? entry.file}` },
    twitter: { card: "summary_large_image", title: entry.title, description: `A story by ${entry.author}.`, images: [`/${entry.image}`] },
    authors: [{ name: entry.author }],
    openGraph: {
      title: entry.title,
      description: `A story by ${entry.author}.`,
      images: [`/${entry.image}`],
      type: "article",
      siteName: "A Picture Is Worth 1000 Words",
      url: `/stories/${entry.slug ?? entry.file}`,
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
  const entry = getStory(slug) ?? await published(slug, "story");

  if (!entry) {
    notFound();
  }

  if (entry.slug && slug !== entry.slug) permanentRedirect(`/stories/${entry.slug}`);

  const index = getStoryNumber(entry) - 1;
  const story = entry.body ?? await loadStoryText(entry);

  return (
    <>
    <JsonLd data={{
      "@context": "https://schema.org",
      "@type": "CreativeWork",
      name: entry.title,
      author: { "@type": "Person", name: entry.author },
      url: "https://www.pictureonethousandwords.com/stories/" + (entry.slug ?? entry.file),
      image: "https://www.pictureonethousandwords.com/" + entry.image,
      genre: entry.category,
      inLanguage: "en",
    }} />
    <StoryReader
      key={entry.file}
      index={index}
      publication={entry.number ? entry : null}
      initialStory={story}
    />
    </>
  );
}
