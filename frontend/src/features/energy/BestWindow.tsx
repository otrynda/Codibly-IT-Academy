import { useEffect, useState } from "react";
import { getBestWindow, type ChargingWindow } from "../../api";
import { DURATION_OPTIONS } from "../../lib/constants";
import { formatLocal, useLang } from "../../i18n";
import { readJson, readNumber } from "../../lib/storage";
import { UK_TZ } from "../../lib/ukTime";
import ErrorText from "../../components/ui/ErrorText";
import { Skeleton } from "../../components/ui/Skeleton";

function hhmm(iso: string, locale: string): string {
  return new Date(iso).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", timeZone: UK_TZ });
}

function isChargingWindow(value: unknown): value is ChargingWindow {
  const w = value as ChargingWindow | null;
  return (
    typeof w?.start === "string" &&
    typeof w?.end === "string" &&
    typeof w?.cleanEnergyPercent === "number" &&
    !Number.isNaN(Date.parse(w.start)) &&
    !Number.isNaN(Date.parse(w.end))
  );
}

function loadSaved(): ChargingWindow | null {
  const w = readJson("bestWindow", isChargingWindow);
  return w && Date.parse(w.end) > Date.now() ? w : null;
}

function ResultSkeleton({ withButton }: { withButton: boolean }) {
  return (
    <div className="result result-skeleton">
      <Skeleton className="laptime-skeleton" />
      <Skeleton width="min(440px, 90%)" />
      <Skeleton width="min(240px, 60%)" />
      {withButton && <Skeleton shape="block" width="min(300px, 80%)" height={42} />}
    </div>
  );
}

type Props = {
  onPick?: (w: ChargingWindow) => void;
  onResult?: (w: ChargingWindow | null) => void;
};

export default function BestWindow({ onPick, onResult }: Props) {
  const { t, locale } = useLang();
  const [hours, setHours] = useState(() => readNumber("bestHours", DURATION_OPTIONS, 3));
  const [result, setResult] = useState<ChargingWindow | null>(loadSaved);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    localStorage.setItem("bestHours", String(hours));
  }, [hours]);

  useEffect(() => {
    if (result) localStorage.setItem("bestWindow", JSON.stringify(result));
    else localStorage.removeItem("bestWindow");
    onResult?.(result);
  }, [result, onResult]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      setResult(await getBestWindow(hours));
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="card" data-label="BEST TIME">
      <h2>{t.bestTitle}</h2>
      <form onSubmit={handleSubmit} className="row">
        <label>
          {t.chargingTime}
          <select value={hours} onChange={(e) => setHours(Number(e.target.value))}>
            {DURATION_OPTIONS.map((h) => (
              <option key={h} value={h}>
                {h} h
              </option>
            ))}
          </select>
        </label>
        <button type="submit" disabled={loading}>
          {loading ? t.searching : t.find}
        </button>
      </form>

      <ErrorText error={error} />

      <div aria-live="polite" aria-busy={loading}>
        {loading ? (
          <ResultSkeleton withButton={onPick !== undefined} />
        ) : (
          result && (
            <div className="result">
              <p className="laptime">
                {hhmm(result.start, locale)} → {hhmm(result.end, locale)}
              </p>
              <p className="mono muted">
                {formatLocal(result.start, locale)} – {formatLocal(result.end, locale)} (UK)
              </p>
              <p>
                {t.avgClean}: <b className="accent">{result.cleanEnergyPercent}%</b>
              </p>
              {onPick && (
                <button type="button" onClick={() => onPick(result)}>
                  {t.reserveWindow}
                </button>
              )}
            </div>
          )
        )}
      </div>
    </section>
  );
}
