"use client";

import { useEffect } from "react";
import { useLanguage } from "@/contexts/LanguageContext";

export default function GoogleTranslate() {
  const { language, languageReady } = useLanguage();

  useEffect(() => {
    if (!languageReady || language === "en") return;

    if (document.getElementById("google-translate-script")) {
      return;
    }

    window.googleTranslateElementInit = function () {
      new window.google.translate.TranslateElement(
        {
          pageLanguage: "en",
          includedLanguages:
            "en,es,fr,de,it,pt,zh-CN,ja,ko,ar,hi,ru",
          autoDisplay: false,
        },
        "google_translate_element"
      );
    };

    const script = document.createElement("script");

    script.id = "google-translate-script";
    script.src =
      "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";

    script.async = true;

    document.body.appendChild(script);
  }, [language, languageReady]);

  return <div id="google_translate_element" />;
}