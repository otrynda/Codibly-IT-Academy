import { useState } from "react";
import type { DayMix } from "../api";
import { FUEL_NAMES, useLang } from "../i18n";

export const FUEL_COLORS: Record<string, string> = {
  wind: "#4f9d8f", solar: "#e8b13a", hydro: "#3d7bb6", nuclear: "#8e6bbf",
  biomass: "#7a9a3c", gas: "#c9694a", coal: "#4a4a4a", imports: "#9aa3ad", other: "#c7b9a6",
};

function pieBackground(mix: DayMix["mix"]): string {
  let start = 0;
  const parts = mix
    .filter((f) => f.perc > 0)
    .map((f) => {
      const end = start + f.perc;
      const part = `${FUEL_COLORS[f.fuel] ?? "#ccc"} ${start}% ${end}%`;
      start = end;
      return part;
    });
  return `conic-gradient(${parts.join(", ")})`;
}

type Props = { days: DayMix[] | null; error: string | null };

export default function EnergyMix({ days, error }: Props) {
  const { t, lang, locale } = useLang();
  const [view, setView] = useState<"donut" | "bars">("donut");

  if (error) return <p className="error">{t.mixError}: {error}</p>;
  if (!days) return <p className="loading">{t.mixLoading}</p>;

  const bestIdx = days.reduce(
    (best, d, i) => ((d.cleanEnergyPercent ?? -1) > (days[best].cleanEnergyPercent ?? -1) ? i : best),
    0,
  );
  const bestLabel = lang === "pl" ? "Najczystszy dzień" : "Cleanest day";
  const fuelName = (fuel: string) => FUEL_NAMES[lang][fuel] ?? fuel;
  const dayLabel = (date: string, i: number) =>
    `${t.days[i] ?? ""} · ${new Date(date).toLocaleDateString(locale, { day: "numeric", month: "long", timeZone: "Europe/London" })}`;

  return (
    <section className="card" data-label="MIX">
      <div className="card-head">
        <h2>{t.mixTitle}</h2>
        <div className="seg" role="group">
          <button type="button" className={view === "donut" ? "active" : ""} onClick={() => setView("donut")}>{t.viewRings}</button>
          <button type="button" className={view === "bars" ? "active" : ""} onClick={() => setView("bars")}>{t.viewBars}</button>
        </div>
      </div>

      {view === "donut" ? (
        <div className="mix-grid">
          {days.map((day, i) => (
            <article key={day.date} className={`mix-day${i === bestIdx ? " best-day" : ""}`}>
              <h3>{dayLabel(day.date, i)}</h3>
              {i === bestIdx && <span className="best-badge">★ {bestLabel}</span>}
              <div className="pie" style={{ background: pieBackground(day.mix) }}>
                <div className="pie-hole">
                  <strong>{day.cleanEnergyPercent ?? "–"}%</strong>
                  <span>{t.clean}</span>
                </div>
              </div>
              <ul className="legend">
                {day.mix.filter((f) => f.perc > 0).map((f) => (
                  <li key={f.fuel}>
                    <span className="dot" style={{ background: FUEL_COLORS[f.fuel] }} />
                    {fuelName(f.fuel)} <b>{f.perc}%</b>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      ) : (
        <div className="bars">
          {days.map((day, i) => (
            <div key={day.date} className={`bar-row${i === bestIdx ? " best-day" : ""}`}>
              <div className="bar-label">
                <span>
                  {dayLabel(day.date, i)}
                  {i === bestIdx && <span className="best-badge">★ {bestLabel}</span>}
                </span>
                <b>{day.cleanEnergyPercent ?? "–"}% {t.clean}</b>
              </div>
              <div className="bar">
                {day.mix.filter((f) => f.perc > 0).map((f) => (
                  <span
                    key={f.fuel}
                    style={{ width: `${f.perc}%`, background: FUEL_COLORS[f.fuel] }}
                    title={`${fuelName(f.fuel)} ${f.perc}%`}
                  />
                ))}
              </div>
            </div>
          ))}
          <ul className="legend legend-inline">
            {Object.keys(FUEL_COLORS).map((fuel) => (
              <li key={fuel}>
                <span className="dot" style={{ background: FUEL_COLORS[fuel] }} />
                {fuelName(fuel)}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
