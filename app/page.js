"use client";

import { useState, useEffect } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import About from "@/components/About";
import Gallery from "@/components/Gallery";

export default function Home() {
  const [view, setView] = useState("home");

  useEffect(() => {
    function syncHash() {
      const hash = window.location.hash.slice(1);

      setView(
        hash === "gallery" || hash.startsWith("entry-")
          ? "gallery"
          : "home"
      );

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
      <Header />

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