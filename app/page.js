"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

import Header from "@/components/Header";
import Footer from "@/components/Footer";
import About from "@/components/About";
import Gallery from "@/components/Gallery";

import { ENTRIES } from "@/lib/stories";

export default function Home() {
  const router = useRouter();
  const [view, setView] = useState("home");

  useEffect(() => {
    function syncHash() {
      const hash = window.location.hash;

      const match = /^#entry-(\d+)$/.exec(hash);
      const index = match ? Number(match[1]) - 1 : -1;

      if (index >= 0 && index < ENTRIES.length) {
        router.replace(`/stories/${ENTRIES[index].file}`);
        return;
      }

      setView(hash === "#gallery" ? "gallery" : "home");

      window.scrollTo({ top: 0 });
    }

    syncHash();

    window.addEventListener("hashchange", syncHash);

    return () => {
      window.removeEventListener("hashchange", syncHash);
    };
  }, [router]);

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
      </main>

      <Footer />
    </>
  );
}