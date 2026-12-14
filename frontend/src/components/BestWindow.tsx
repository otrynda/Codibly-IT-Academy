import { useEffect, useState } from "react";
import { getBestWindow, type ChargingWindow } from "../api";
import { formatLocal, useLang } from "../i18n";
function hhmm(iso: string, locale: string): string {
  return new Date(iso).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" });
}

type Props = {
  onPick?: (w: ChargingWindow) => void;
  onResult?: (w: ChargingWindow | null) => void;
};

function loadSaved(): ChargingWindow | null {
  try {
    const w = JSON.parse(localStorage.getItem("bestWindow") ?? "null") as ChargingWindow | null;
    return w && new Date(w.end).getTime() > Date.now() ? w : null;
  } catch {
    return null;
  }
}

export default function BestWindow({ onPick, onResult }: Props) {
  const { t, locale } = useLang();
  const [hours, setHours] = useState(() => Number(localStorage.getItem("bestHours")) || 3);
  const [result, setResult] = useState<ChargingWindow | null>(loadSaved);

  useEffect(() => {
    localStorage.setItem("bestHours", String(hours));
  }, [hours]);

  useEffect(() => {
    if (result) localStorage.setItem("bestWindow", JSON.stringify(result));
    else localStorage.removeItem("bestWindow");
    onResult?.(result);
  }, [result, onResult]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      setResult(await getBestWindow(hours));
    } catch (err) {
      setError((err as Error).message);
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
            {[1, 2, 3, 4, 5, 6].map((h) => (
              <option key={h} value={h}>{h} h</option>
            ))}
          </select>
        </label>
        <button type="submit" disabled={loading}>
          {loading ? t.searching : t.find}
        </button>
      </form>

      {error && <p className="error">{error}</p>}

      {result && (
        <div className="result">
          <p className="laptime">{hhmm(result.start, locale)} → {hhmm(result.end, locale)}</p>
          <p className="mono muted">
            {formatLocal(result.start, locale)} – {formatLocal(result.end, locale)} (UK)
          </p>
          <p>{t.avgClean}: <b className="accent">{result.cleanEnergyPercent}%</b></p>
          {onPick && (
            <button type="button" onClick={() => onPick(result)}>
              {t.reserveWindow}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
