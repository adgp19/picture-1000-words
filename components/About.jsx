import Link from "@/components/SiteLink";

export default function About() {
  return (
    <section id="home" className="about">
      <h2>About this project</h2>

      <p>
        Every picture has a story waiting behind it, real or not.
        On this site we choose one picture and free write a thousand
        words about what happened or what might be happening in it:
        who is there, what just happened, and what might happen next.
      </p>

      <p>
        No planning, no heavy editing. We look at the picture, start
        writing, and see where it goes. Each story is its own page,
        and the full collection lives in the gallery. Some stories
        may include sensitive content. Read at your own discretion.
      </p>

      <p className="cta">
        <Link
          href="/gallery"
          id="enter"
          className="cta-button"
        >
          Browse the gallery →
        </Link>
      </p>
    </section>
  );
}
