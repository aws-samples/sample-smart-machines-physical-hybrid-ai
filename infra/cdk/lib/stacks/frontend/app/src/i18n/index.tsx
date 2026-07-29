import { createContext, useContext, useState, ReactNode, useCallback } from "react";
import en from "./en.json";
import es from "./es.json";
import fr from "./fr.json";
import de from "./de.json";
import ja from "./ja.json";
import ko from "./ko.json";
import sv from "./sv.json";
import nl from "./nl.json";
import it from "./it.json";

export type Locale = "en" | "es" | "fr" | "de" | "ja" | "ko" | "sv" | "nl" | "it";

const bundles: Record<Locale, Record<string, string>> = { en, es, fr, de, ja, ko, sv, nl, it };

export const LOCALE_LABELS: Record<Locale, string> = {
  en: "English",
  ja: "日本語",
  es: "Español",
  fr: "Français",
  de: "Deutsch",
  ko: "한국어",
  sv: "Svenska",
  nl: "Nederlands",
  it: "Italiano",
};

interface I18nContextValue {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: (key: string) => string;
}

const I18nContext = createContext<I18nContextValue>({
  locale: "en",
  setLocale: () => {},
  t: (key) => key,
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>("en");
  const t = useCallback(
    (key: string) => bundles[locale]?.[key] ?? bundles.en[key] ?? key,
    [locale],
  );
  return (
    <I18nContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export const useI18n = () => useContext(I18nContext);
