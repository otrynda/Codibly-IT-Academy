import { useState } from "react";
import { getBestWindow, type ChargingWindow } from "../api";
import { formatLocal, useLang } from "../i18n";


function hhmm(iso: string, locale: string): string {
  return new Date(iso).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
}

type Props = { onPick?: (w: ChargingWindow) => void };

export default function BestWindow({ onPick }: Props) {
  const { t, locale } = useLang();
  const [hours, setHours] = useState(3);
  const [result, setResult] = useState<ChargingWindow | null>(null);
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
          {}
          <p className="laptime">{hhmm(result.start, locale)} → {hhmm(result.end, locale)}</p>
          <p className="mono muted">
            {formatLocal(result.start, locale)} – {formatLocal(result.end, locale)}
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
