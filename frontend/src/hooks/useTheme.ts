import { useEffect } from "react";
import { readChoice } from "../lib/storage";
import { useStoredState } from "./useStoredState";

export const THEMES = ["light", "dark"] as const;
export type Theme = (typeof THEMES)[number];

export function useTheme() {
  const [theme, setTheme] = useStoredState<Theme>("theme", () => readChoice("theme", THEMES, "light"));
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  return [theme, setTheme] as const;
}
