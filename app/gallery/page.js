import Gallery from "@/components/Gallery";

export const metadata = {
  alternates: { canonical: "/gallery" },
  title: "Gallery | A Picture Is Worth 1000 Words",
  description:
    "Explore our collection of fiction and nonfiction stories inspired by photographs.",
};

export default function GalleryPage() {
  return <Gallery />;
}