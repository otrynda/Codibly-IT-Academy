import { useCallback, useEffect, useState } from "react";
import EnergyMix from "./components/EnergyMix";
import BestWindow from "./components/BestWindow";
import ChargersMap from "./components/ChargersMap";
import Reservations from "./components/Reservations";
import Contours from "./components/Contours";
import { getEnergyMix, type ChargingWindow, type DayMix } from "./api";
import { FUEL_NAMES, LangContext, useLang, type Lang } from "./i18n";

type Theme = "light" | "dark";

function App() {
  const [picked, setPicked] = useState<ChargingWindow | null>(null);
  const [best, setBest] = useState<ChargingWindow | null>(null);
  const [chargerId, setChargerId] = useState(() => Number(localStorage.getItem("chargerId")) || 1);
  useEffect(() => {
    localStorage.setItem("chargerId", String(chargerId));
  }, [chargerId]);
  const onBest = useCallback((w: ChargingWindow | null) => setBest(w), []);
  const [days, setDays] = useState<DayMix[] | null>(null);
  const [mixError, setMixError] = useState<string | null>(null);
  useEffect(() => {
    getEnergyMix().then(setDays).catch((e) => setMixError(e.message));
  }, []);
  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem("lang") as Lang) ?? "en");
  const [theme, setTheme] = useState<Theme>(() => (localStorage.getItem("theme") as Theme) ?? "light");

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("theme", theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = lang;
    localStorage.setItem("lang", lang);
  }, [lang]);

  return (
    <LangContext.Provider value={lang}>
      <header className="topbar">
        <div className="brand">
          <span className="logo" aria-hidden="true">⚡</span>
          <span>EV/CHARGE</span>
        </div>
        <div className="toggles">
          <div className="lang-switch" role="group" aria-label="Language">
            <button type="button" className={lang === "en" ? "active" : ""} onClick={() => setLang("en")}>EN</button>
            <button type="button" className={lang === "pl" ? "active" : ""} onClick={() => setLang("pl")}>PL</button>
          </div>
          <button
            type="button"
            className="theme-toggle"
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            aria-label="Toggle theme"
          >
            {theme === "light" ? "☾" : "☀"}
          </button>
        </div>
      </header>

      <Ticker days={days} />

      <main>
        <Hero days={days} />
        <EnergyMix days={days} error={mixError} />
        <BestWindow onPick={(w) => setPicked({ ...w })} onResult={onBest} />
        <Reservations prefill={picked} best={best} selectedId={chargerId} onSelect={setChargerId} />
        <ChargersMap selectedId={chargerId} onSelect={setChargerId} />
      </main>

      <footer className="footer mono">
        Data: Carbon Intensity API (NESO) · Map: © OpenStreetMap · Codibly IT Academy 2026
      </footer>
    </LangContext.Provider>
  );
}
function Hero({ days }: { days: DayMix[] | null }) {
  const { t } = useLang();
  const today = days?.[0]?.cleanEnergyPercent;
  return (
    <section className="hero">
      <Contours days={days} />
      <h1>EV Charging<br />Planner</h1>
      <div className="hero-stat">
        <span className="big">{today ?? "--"}%</span>
        <span className="mono">{t.heroLabel}</span>
      </div>
      <p className="lead">{t.tagline}</p>
    </section>
  );
}
function Ticker({ days }: { days: DayMix[] | null }) {
  const { lang } = useLang();
  const mix = days?.[0]?.mix.filter((f) => f.perc > 0) ?? [];
  if (mix.length === 0) return <div className="ticker" />;
  const items = mix.map((f) => `${(FUEL_NAMES[lang][f.fuel] ?? f.fuel).toUpperCase()} ${f.perc}%`);
  const row = [...items, ...items, ...items];
  return (
    <div className="ticker" aria-hidden="true">
      <div className="track">
        {[...row, ...row].map((text, i) => (
          <span key={i}>{text} ●</span>
        ))}
      </div>
    </div>
  );
}

export default App;
