"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "@/components/SiteLink";
import { useCatalog } from "@/contexts/useCatalog";
import { imagePath } from "@/lib/stories";

export default function About() {
  const ENTRIES = useCatalog();
  const [pick, setPick] = useState(-1);
  const story = ENTRIES[pick];

  function scatter() {
    const choices = ENTRIES.length - (story ? 1 : 0);
    const next = Math.floor(Math.random() * choices);
    setPick(story && next >= pick ? next + 1 : next);
  }

  return (
    <section id="home" className="about">
      <div className="meadow">
        <div className="invitation">
          <p className="eyebrow">About the project</p>
          <h2>One picture.<br /><em>A thousand words.</em></h2>
        </div>
        <button className="blossom" type="button" onClick={scatter}
          aria-label="Scatter the seeds to discover a story">
          <Image src="/1000words.jpg" width={1321} height={1194} unoptimized
            loading="eager" alt="A dandelion made of words, its seeds drifting away" />
          {story && <span key={pick} className="gust" aria-hidden="true">
            {Array.from({length: 13}, (_, i) => (
              <i key={i} style={{
                "--dx": (12 + (i * 13) % 39) + "cqw",
                "--dy": (-9 - (i * 7) % 38) + "cqw",
                "--twist": (i * 29 % 110 - 45) + "deg",
                "--lag": i * 39 + "ms",
              }} />
            ))}
          </span>}
          <span className="whisper">{story ? "Scatter again" : "Tap the dandelion for a story"}</span>
        </button>
        <div className="suggestion" aria-live="polite">
          {story && <Link href={`/stories/${story.slug ?? story.file}`} key={story.file}>
            <Image src={imagePath(story)} alt="" width={64} height={68} />
            <span><small>Read a story</small><strong dir="auto">{story.title}</strong></span>
            <span aria-hidden="true">→</span>
          </Link>}
        </div>
        <div className="invitation intro-copy">
          <p>Every picture has a story waiting behind it, real or not.
            We start with a photograph and write a thousand words about
            who was there, what just happened, or what might happen next.</p>
          <p>No planning, no heavy editing. Just a photograph and a place to begin.</p>
          <Link href="/gallery" id="enter" className="cta-button">
            Browse the gallery <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
      <p className="notice">Some stories may include sensitive content. Read at your own discretion.</p>
    </section>
  );
}
