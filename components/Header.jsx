"use client";

import Link from "@/components/SiteLink";
import { usePathname } from "next/navigation";
import dynamic from "next/dynamic";
import GoogleTranslate from "@/components/GoogleTranslate";

const LanguageSelector = dynamic(
  () => import("@/components/LanguageSelector"),
  { ssr: false }
);

const AuthBar = dynamic(
  () => import("@/components/community/AuthBar"),
  { ssr: false }
);

export default function Header() {
  const pathname = usePathname();

  const isHome = pathname === "/";
  const isGallery =
    pathname === "/gallery" ||
    pathname.startsWith("/stories/");

  return (
    <>
      <header>
        <h1>
          A Picture Is Worth <span>1000</span> Words
        </h1>

        <p>One picture. One thousand words. One story.</p>

        <nav className="topnav" aria-label="Main navigation">
          <Link
            href="/"
            id="nav-home"
            aria-current={isHome ? "page" : undefined}
            className={isHome ? "on" : ""}
          >
            About
          </Link>

          <Link
            href="/gallery"
            id="nav-gallery"
            aria-current={pathname === "/gallery" ? "page" : isGallery ? "location" : undefined}
            className={isGallery ? "on" : ""}
          >
            Gallery
          </Link>
        </nav>

        <LanguageSelector />
        <AuthBar />
        <GoogleTranslate />
      </header>

      <div className="strip"></div>
    </>
  );
}