"use client";

import {
  createContext,
  useContext,
  useSyncExternalStore,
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

function subscribe(onChange) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

function getLanguageSnapshot() {
  let saved;
  try {
    saved = localStorage.getItem("site-language");
  } catch {
    // Storage can be unavailable in restricted browsing contexts.
  }
  const match = document.cookie.match(/(?:^|;\s*)googtrans=\/[^/]*\/([^;]+)/);
  const preferred = saved || (match ? match[1] : "en");
  return LANGUAGES.some(item => item.code === preferred) ? preferred : "en";
}

function getServerSnapshot() {
  return null;
}

export function LanguageProvider({ children }) {
  const snapshot = useSyncExternalStore(subscribe, getLanguageSnapshot, getServerSnapshot);
  const language = snapshot ?? "en";
  const languageReady = snapshot !== null;

    function changeLanguage(lang) {
        if (!LANGUAGES.some(item => item.code === lang)) {
            return;
        }

        if (lang === language) return;

        try {
          localStorage.setItem("site-language", lang);
        } catch {
          // The translation cookie remains available as a fallback.
        }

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