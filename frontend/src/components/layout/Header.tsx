import type { Theme } from "../../hooks/useTheme";
import { LANGS, useLang, type Lang } from "../../i18n";

type Props = { lang: Lang; onLang: (lang: Lang) => void; theme: Theme; onTheme: (theme: Theme) => void };

export default function Header({ lang, onLang, theme, onTheme }: Props) {
  const { t } = useLang();
  return (
    <header className="topbar">
      <div className="brand">
        <span className="logo" aria-hidden="true">
          ⚡
        </span>
        <span>EV/CHARGE</span>
      </div>
      <div className="toggles">
        <div className="lang-switch" role="group" aria-label={t.language}>
          {LANGS.map((code) => (
            <button
              key={code}
              type="button"
              className={lang === code ? "active" : ""}
              aria-pressed={lang === code}
              onClick={() => onLang(code)}
            >
              {code.toUpperCase()}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="theme-toggle"
          onClick={() => onTheme(theme === "light" ? "dark" : "light")}
          aria-label={theme === "light" ? t.themeDark : t.themeLight}
          title={theme === "light" ? t.themeDark : t.themeLight}
        >
          {theme === "light" ? "☾" : "☀"}
        </button>
      </div>
    </header>
  );
}
