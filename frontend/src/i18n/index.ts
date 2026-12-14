import { createContext, useContext } from "react";
import { ApiError } from "../api";
import { UK_TZ } from "../lib/ukTime";
import { en, type ErrorTexts, type Texts } from "./en";
import { pl } from "./pl";

export type { Texts } from "./en";

export const LANGS = ["en", "pl"] as const;
export type Lang = (typeof LANGS)[number];

const texts: Record<Lang, Texts> = { en, pl };

export const FUEL_NAMES: Record<Lang, Record<string, string>> = {
  en: {},
  pl: {
    wind: "wiatr",
    solar: "słońce",
    hydro: "woda",
    nuclear: "atom",
    biomass: "biomasa",
    gas: "gaz",
    coal: "węgiel",
    imports: "import",
    other: "inne",
  },
};

export const LangContext = createContext<Lang>("en");

export function useLang() {
  const lang = useContext(LangContext);
  return {
    lang,
    t: texts[lang],
    locale: lang === "pl" ? "pl-PL" : "en-GB",
  };
}

export function errorMessage(error: unknown, t: Texts): string {
  if (error instanceof ApiError) {
    const translated = error.code ? (t.errors as ErrorTexts)[error.code] : undefined;
    return translated ?? t.genericError;
  }
  if (error instanceof TypeError) {
    return t.networkError;
  }
  return t.genericError;
}

export function formatLocal(iso: string, locale: string): string {
  return new Date(iso).toLocaleString(locale, {
    timeZone: UK_TZ,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}
