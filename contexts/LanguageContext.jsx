"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
} from "react";

const LanguageContext = createContext(null);

export const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "es", label: "Español" },
  { code: "fr", label: "Français" },
  { code: "de", label: "Deutsch" },
  { code: "it", label: "Italiano" },
  { code: "pt", label: "Português" },
  { code: "zh-CN", label: "中文 (简体)" },
  { code: "ja", label: "日本語" },
  { code: "ko", label: "한국어" },
  { code: "ar", label: "العربية" },
  { code: "hi", label: "हिन्दी" },
  { code: "ru", label: "Русский" },
];

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState("en");
  const [languageReady, setLanguageReady] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("site-language");

    const match = document.cookie.match(
        /(?:^|;\s*)googtrans=\/[^/]*\/([^;]+)/
    );

    const preferred = saved || (match ? match[1] : "en");

    setLanguage(
        LANGUAGES.some(item => item.code === preferred)
        ? preferred
        : "en"
    );

    setLanguageReady(true);
    }, []);

    function changeLanguage(lang) {
        if (!LANGUAGES.some(item => item.code === lang)) {
            return;
        }

        if (lang === language) return;

        localStorage.setItem("site-language", lang);

        const host = window.location.hostname;
        const expire =
            "expires=Thu, 01 Jan 1970 00:00:00 GMT";

        document.cookie =
            `googtrans=; path=/; ${expire}`;

        document.cookie =
            `googtrans=; path=/; domain=${host}; ${expire}`;

        if (lang !== "en") {
            document.cookie =
            `googtrans=/en/${lang}; path=/; max-age=31536000`;

            document.cookie =
            `googtrans=/en/${lang}; path=/; domain=${host}; max-age=31536000`;
        }

        window.location.reload();
    }

  return (
    <LanguageContext.Provider
      value={{ language, changeLanguage, languageReady }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);

  if (!context) {
    throw new Error(
      "useLanguage must be used inside LanguageProvider"
    );
  }

  return context;
}