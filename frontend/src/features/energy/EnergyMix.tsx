import { useState } from "react";
import type { DayMix } from "../../api";
import { FUEL_NAMES, useLang } from "../../i18n";
import { FUEL_COLORS } from "./fuelColors";
import { UK_TZ } from "../../lib/ukTime";
import ErrorText from "../../components/ui/ErrorText";
import { Loading, Skeleton } from "../../components/ui/Skeleton";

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

type View = "donut" | "bars";
type Props = { days: DayMix[] | null; loading: boolean; error: unknown };

const SKELETON_DAYS = [0, 1, 2];
const SKELETON_LEGEND = ["9ch", "11ch", "8ch", "10ch", "9ch", "7ch"];

function EnergyMixSkeleton({ view }: { view: View }) {
  if (view === "bars") {
    return (
      <div className="bars">
        {SKELETON_DAYS.map((i) => (
          <div key={i} className="bar-row">
            <div className="bar-label">
              <Skeleton width="40%" />
              <Skeleton width="12%" />
            </div>
            <Skeleton shape="block" height={34} />
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="mix-grid">
      {SKELETON_DAYS.map((i) => (
        <div key={i} className="mix-day">
          <Skeleton width="60%" className="mix-day-title" />
          <Skeleton shape="circle" className="pie-skeleton" />
          <div className="legend">
            {SKELETON_LEGEND.map((width, j) => (
              <Skeleton key={j} width={width} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function EnergyMix({ days, loading, error }: Props) {
  const { t, lang, locale } = useLang();
  const [view, setView] = useState<View>("donut");

  if (error) return <ErrorText error={error} prefix={t.mixError} />;

  const viewButton = (value: View, label: string) => (
    <button
      type="button"
      className={view === value ? "active" : ""}
      aria-pressed={view === value}
      onClick={() => setView(value)}
    >
      {label}
    </button>
  );
  const header = (
    <div className="card-head">
      <h2>{t.mixTitle}</h2>
      <div className="seg" role="group" aria-label={t.chartType}>
        {viewButton("donut", t.viewRings)}
        {viewButton("bars", t.viewBars)}
      </div>
    </div>
  );

  if (loading || !days) {
    return (
      <section className="card" data-label="MIX" aria-busy="true">
        {header}
        <Loading label={t.mixLoading} showLabel>
          <EnergyMixSkeleton view={view} />
        </Loading>
      </section>
    );
  }

  const bestIdx = days.reduce(
    (best, d, i) => ((d.cleanEnergyPercent ?? -1) > (days[best].cleanEnergyPercent ?? -1) ? i : best),
    0,
  );
  const fuelName = (fuel: string) => FUEL_NAMES[lang][fuel] ?? fuel;
  const dayLabel = (date: string, i: number) =>
    `${t.days[i] ?? ""} · ${new Date(date).toLocaleDateString(locale, { day: "numeric", month: "long", timeZone: UK_TZ })}`;

  return (
    <section className="card" data-label="MIX">
      {header}

      {view === "donut" ? (
        <div className="mix-grid">
          {days.map((day, i) => (
            <article key={day.date} className={`mix-day${i === bestIdx ? " best-day" : ""}`}>
              <h3>{dayLabel(day.date, i)}</h3>
              {i === bestIdx && <span className="best-badge">★ {t.cleanestDay}</span>}
              <div className="pie" style={{ background: pieBackground(day.mix) }}>
                <div className="pie-hole">
                  <strong>{day.cleanEnergyPercent ?? "–"}%</strong>
                  <span>{t.clean}</span>
                </div>
              </div>
              <ul className="legend">
                {day.mix
                  .filter((f) => f.perc > 0)
                  .map((f) => (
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
                  {i === bestIdx && <span className="best-badge">★ {t.cleanestDay}</span>}
                </span>
                <b>
                  {day.cleanEnergyPercent ?? "–"}% {t.clean}
                </b>
              </div>
              <div className="bar">
                {day.mix
                  .filter((f) => f.perc > 0)
                  .map((f) => (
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
