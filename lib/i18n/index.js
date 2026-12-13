import en from "./en";
import es from "./es";
import fr from "./fr";
import de from "./de";
import it from "./it";
import pt from "./pt";
import zhCN from "./zh-CN";
import ja from "./ja";
import ko from "./ko";
import ar from "./ar";
import hi from "./hi";
import ru from "./ru";

const dictionaries = {
  en,
  es,
  fr,
  de,
  it,
  pt,
  "zh-CN": zhCN,
  ja,
  ko,
  ar,
  hi,
  ru,
};

export function translate(
  language,
  key,
  variables = {}
) {
  const dictionary =
    dictionaries[language] ?? en;

  const message =
    dictionary[key] ??
    en[key] ??
    key;

  return message.replace(
    /\{(\w+)\}/g,
    (match, name) => {
      return Object.hasOwn(variables, name)
        ? String(variables[name])
        : match;
    }
  );
}

export function getDirection(language) {
  return language === "ar" ? "rtl" : "ltr";
}