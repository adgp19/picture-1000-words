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
      <header className="studio">
        <svg className="iris" viewBox="0 0 48 48" aria-hidden="true">
          {[0,60,120,180,240,300].map(angle => (
            <path stroke="#130e0d" strokeWidth="1.8" key={angle} transform={`rotate(${angle} 24 24)`} d="M6 12A22 22 0 0 1 26 2L34 16H13Z" />
          ))}
        </svg>
        <h1>
          A Picture Is Worth <span>1000</span> Words
        </h1>



        <nav className="topnav" aria-label="Main navigation">
          <Link
            href="/#home"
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
