"use client";

import { useState, useEffect } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { getTranslation } from "@/lib/translations";

export function useStoryTranslation(entry) {
  const { language } = useLanguage();
  const [result, setResult] = useState(null);

  const key = `${entry.file}:${language}`;

  useEffect(() => {
    let active = true;

    getTranslation(entry, language).then(data => {
      if (active) {
        setResult({ key, data });
      }
    });

    return () => {
      active = false;
    };
  }, [entry, language, key]);

  return result?.key === key ? result.data : null;
}