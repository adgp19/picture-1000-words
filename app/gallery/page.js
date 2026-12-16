import { Suspense } from "react";
import { connection } from "next/server";
import { published } from "@/lib/publications.server";
import Gallery from "@/components/Gallery";

export const metadata = {
  alternates: { canonical: "/gallery" },
  title: "Gallery | A Picture Is Worth 1000 Words",
  description:
    "Explore our collection of fiction and nonfiction stories inspired by photographs.",
};

export default function GalleryPage() {
  return <Suspense fallback={<p>Loading gallery…</p>}><Library /></Suspense>;
}

async function Library() {
  await connection();
  return <Gallery initial={await published("", "list")} />;
}
