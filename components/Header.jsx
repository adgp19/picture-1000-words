"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LANGUAGES,
  useLanguage,
} from "@/contexts/LanguageContext";

export default function Header() {
  const { language, changeLanguage } = useLanguage();
  const pathname = usePathname();

  const isHome = pathname === "/";
  const isGallery =
    pathname === "/gallery" ||
    pathname.startsWith("/stories/");

  return (
    <>
      <header>
        <h1>A Picture Is Worth <span>1000</span> Words</h1>
        <p>One picture. One thousand words. One story.</p>

        <nav className="topnav">
          <Link
            href="/"
            id="nav-home"
            className={isHome ? "on" : ""}
          >
            About
          </Link>

          <Link
            href="/gallery"
            id="nav-gallery"
            className={isGallery ? "on" : ""}
          >
            Gallery
          </Link>
        </nav>

        <div className="lang">
          🌐 Read in{" "}

          <select
            id="lang"
            className="notranslate"
            translate="no"
            aria-label="Translate this page"
            value={language}
            onChange={event => changeLanguage(event.target.value)}
          >
            {LANGUAGES.map(item => (
              <option key={item.code} value={item.code}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div id="google_translate_element"></div>
      </header>

      <div className="strip"></div>
    </>
  );
}