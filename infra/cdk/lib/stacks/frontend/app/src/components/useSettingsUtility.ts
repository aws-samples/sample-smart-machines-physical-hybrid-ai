import { useState } from "react";
import { applyMode, Mode } from "@cloudscape-design/global-styles";
import { TopNavigationProps } from "@cloudscape-design/components/top-navigation";
import { useI18n, Locale, LOCALE_LABELS } from "../i18n";

export type VisualMode = "light" | "dark" | "browser";

function applyVisualMode(mode: VisualMode) {
  if (mode === "browser") {
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    applyMode(prefersDark ? Mode.Dark : Mode.Light);
  } else {
    applyMode(mode === "dark" ? Mode.Dark : Mode.Light);
  }
}

export function useSettingsUtility(): TopNavigationProps.Utility {
  const { t, locale, setLocale } = useI18n();
  const [visualMode, setVisualMode] = useState<VisualMode>("dark");

  const check = (v: string, current: string) => (v === current ? " ✓" : "");
  const locales = Object.keys(LOCALE_LABELS) as Locale[];

  return {
    type: "menu-dropdown",
    iconName: "settings",
    ariaLabel: t("settings.title"),
    items: [
      {
        id: "language",
        text: t("settings.language"),
        items: locales.map((l) => ({
          id: `lang-${l}`,
          text: `${LOCALE_LABELS[l]}${check(l, locale)}`,
        })),
      },
      {
        id: "visual-mode",
        text: t("settings.visualMode"),
        items: [
          { id: "mode-browser", text: `${t("settings.browserDefault")}${check("browser", visualMode)}` },
          { id: "mode-light", text: `${t("settings.light")}${check("light", visualMode)}` },
          { id: "mode-dark", text: `${t("settings.dark")}${check("dark", visualMode)}` },
        ],
      },
    ],
    onItemClick: ({ detail }) => {
      if (detail.id.startsWith("lang-")) {
        setLocale(detail.id.replace("lang-", "") as Locale);
      } else if (detail.id === "mode-browser") {
        setVisualMode("browser"); applyVisualMode("browser");
      } else if (detail.id === "mode-light") {
        setVisualMode("light"); applyVisualMode("light");
      } else if (detail.id === "mode-dark") {
        setVisualMode("dark"); applyVisualMode("dark");
      }
    },
  };
}
