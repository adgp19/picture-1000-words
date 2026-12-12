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

  useEffect(() => {
    const match = document.cookie.match(
      /(?:^|;\s*)googtrans=\/[^/]*\/([^;]+)/
    );

    const saved = match ? match[1] : "en";

    if (LANGUAGES.some(item => item.code === saved)) {
      setLanguage(saved);
    }
  }, []);

  function changeLanguage(lang) {
    if (!LANGUAGES.some(item => item.code === lang)) {
      return;
    }

    setLanguage(lang);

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
    }
  }

  return (
    <LanguageContext.Provider
      value={{ language, changeLanguage }}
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