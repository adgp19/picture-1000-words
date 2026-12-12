"use client";

import { useState, useEffect } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import About from "@/components/About";

export default function Home() {
  const [view, setView] = useState("home");

  useEffect(() => {
    function syncHash() {
      const hash = window.location.hash.slice(1);
      setView(hash === "gallery" ? "gallery" : "home");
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

        {view === "gallery" && (
          <section id="gallery">
            <h2 style={{ textAlign: "center" }}>Gallery</h2>
            <p className="lead" id="count"></p>

            <h3 className="shead">Fiction</h3>
            <div className="grid" id="grid-fiction"></div>

            <h3 className="shead">Nonfiction</h3>
            <div className="grid" id="grid-nonfiction"></div>
          </section>
        )}
      </main>

      <Footer />
    </>
  );
}
