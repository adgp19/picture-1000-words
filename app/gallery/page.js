import { loadStoryCounts } from "@/lib/stories.server";
import Gallery from "@/components/Gallery";

export const metadata = {
  alternates: { canonical: "/gallery" },
  title: "Gallery | A Picture Is Worth 1000 Words",
  description:
    "Explore our collection of fiction and nonfiction stories inspired by photographs.",
};

export default async function GalleryPage() {
  const counts = await loadStoryCounts();
  return <Gallery counts={counts} />;
}