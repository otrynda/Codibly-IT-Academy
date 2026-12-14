import { useEffect, useState } from "react";
import { getEnergyMix, type DayMix } from "../api";

// Kolor dla każdego źródła energii
const FUEL_COLORS: Record<string, string> = {
  wind: "#4f9d8f", solar: "#e8b13a", hydro: "#3d7bb6", nuclear: "#8e6bbf",
  biomass: "#7a9a3c", gas: "#c9694a", coal: "#4a4a4a", imports: "#9aa3ad", other: "#c7b9a6",
};

// Zamienia listę udziałów na "conic-gradient", czyli kolorowe koło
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

function dayLabel(date: string, index: number): string {
  const names = ["Today", "Tomorrow", "Day after tomorrow"];
  const pretty = new Date(date).toLocaleDateString(undefined, { day: "numeric", month: "long" });
  return `${names[index] ?? ""} · ${pretty}`;
}

export default function EnergyMix() {
  const [days, setDays] = useState<DayMix[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getEnergyMix().then(setDays).catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="error">Could not load energy mix: {error}</p>;
  if (!days) return <p className="loading">Loading energy mix… (the server may need ~50 s to wake up)</p>;

  return (
    <section className="card">
      <h2>UK energy mix</h2>
      <div className="mix-grid">
        {days.map((day, i) => (
          <article key={day.date} className="mix-day">
            <h3>{dayLabel(day.date, i)}</h3>
            <div className="pie" style={{ background: pieBackground(day.mix) }}>
              <div className="pie-hole">
                <strong>{day.cleanEnergyPercent ?? "–"}%</strong>
                <span>clean</span>
              </div>
            </div>
            <ul className="legend">
              {day.mix.filter((f) => f.perc > 0).map((f) => (
                <li key={f.fuel}>
                  <span className="dot" style={{ background: FUEL_COLORS[f.fuel] }} />
                  {f.fuel} <b>{f.perc}%</b>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
}