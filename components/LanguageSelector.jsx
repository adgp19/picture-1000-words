"use client";

import {
  LANGUAGES,
  useLanguage,
} from "@/contexts/LanguageContext";

const READ_IN_LABELS = {
  en: "Read in",
  es: "Leer en",
  fr: "Lire en",
  de: "Lesen auf",
  it: "Leggi in",
  pt: "Ler em",
  "zh-CN": "阅读语言",
  ja: "読む言語",
  ko: "읽기 언어",
  ar: "اقرأ باللغة",
  hi: "इस भाषा में पढ़ें",
  ru: "Читать на",
};

export default function LanguageSelector() {
  const {
    language,
    changeLanguage,
    languageReady,
  } = useLanguage();

  if (!languageReady) return null;

  return (
    <div className="lang notranslate" translate="no">
      🌐 {READ_IN_LABELS[language] || READ_IN_LABELS.en}{" "}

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
  );
}