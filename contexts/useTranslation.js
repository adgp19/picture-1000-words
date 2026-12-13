"use client";

import { useCallback } from "react";
import { useLanguage } from "@/contexts/LanguageContext";

import {
  translate,
  getDirection,
} from "@/lib/i18n";

export function useTranslation() {
  const {
    language,
    languageReady,
  } = useLanguage();

  const t = useCallback(
    (key, variables = {}) => {
      return translate(
        language,
        key,
        variables
      );
    },
    [language]
  );

  return {
    t,
    language,
    languageReady,
    direction: getDirection(language),
  };
}