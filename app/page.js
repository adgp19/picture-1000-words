"use client";

import { useState, useEffect } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import About from "@/components/About";
import Gallery from "@/components/Gallery";
import StoryReader from "@/components/StoryReader";
import { ENTRIES } from "@/lib/stories";

export default function Home() {
  const [view, setView] = useState("home");
  const [storyIndex, setStoryIndex] = useState(0);

  useEffect(() => {
    function syncHash() {
      const hash = window.location.hash;

      const match = /^#entry-(\d+)$/.exec(hash);
      const index = match ? Number(match[1]) - 1 : -1;

      if (index >= 0 && index < ENTRIES.length) {
        setStoryIndex(index);
        setView("entry");
      } else if (hash === "#gallery") {
        setView("gallery");
      } else {
        setView("home");
      }

      window.scrollTo({ top: 0 });
    }

    syncHash();

    window.addEventListener("hashchange", syncHash);

    return () => {
      window.removeEventListener("hashchange", syncHash);
    };
  }, []);

  function browseGallery() {
    window.location.hash = "gallery";
  }

  return (
    <>
      <Header view={view} />

      <main>
        {view === "home" && (
          <About onBrowse={browseGallery} />
        )}

        {view === "gallery" && <Gallery />}

        {view === "entry" && (
          <StoryReader
            key={storyIndex}
            index={storyIndex}
          />
        )}
      </main>

      <Footer />
    </>
  );
}