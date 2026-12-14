import { useState } from "react";
import { getBestWindow, type ChargingWindow } from "../api";

// Zamienia czas UTC z backendu na lokalny czas przeglądarki, np. "Mon, 15 Dec, 01:00"
export function formatLocal(iso: string): string {
  return new Date(iso).toLocaleString("en-GB", {
    weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
  });
}

type Props = { onPick?: (w: ChargingWindow) => void };

export default function BestWindow({ onPick }: Props) {
  const [hours, setHours] = useState(3);
  const [result, setResult] = useState<ChargingWindow | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault(); // formularz nie przeładowuje strony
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
    <section className="card">
      <h2>Best time to charge</h2>
      <form onSubmit={handleSubmit} className="row">
        <label>
          Charging time
          <select value={hours} onChange={(e) => setHours(Number(e.target.value))}>
            {[1, 2, 3, 4, 5, 6].map((h) => (
              <option key={h} value={h}>{h} h</option>
            ))}
          </select>
        </label>
        <button type="submit" disabled={loading}>
          {loading ? "Searching…" : "Find cleanest window"}
        </button>
      </form>

      {error && <p className="error">{error}</p>}

      {result && (
        <div className="result">
          <p>
            <strong>{formatLocal(result.start)}</strong> → <strong>{formatLocal(result.end)}</strong>
          </p>
          <p>Average clean energy: <b>{result.cleanEnergyPercent}%</b></p>
          {onPick && (
            <button type="button" onClick={() => onPick(result)}>
              Reserve a charger for this window
            </button>
          )}
        </div>
      )}
    </section>
  );
}