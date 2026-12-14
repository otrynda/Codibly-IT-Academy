import { useEffect, useMemo, useState } from "react";
import { getChargers, type Charger } from "../api";
import { chargerLabel, useLang } from "../i18n";
import RealMap from "./RealMap";

export const COORDS: Record<number, [number, number]> = {
  1: [51.5308, -0.1238],
  2: [53.4774, -2.2309],
  3: [55.9521, -3.1893],
  4: [51.4491, -2.5813],
  5: [52.4778, -1.8990],
  6: [53.7950, -1.5476],
  7: [55.8590, -4.2580],
  8: [51.4757, -3.1791],
  9: [54.9683, -1.6174],
  10: [52.1943, 0.1373],
};

export function formatCoords([lat, lng]: [number, number]): string {
  return `${Math.abs(lat).toFixed(4)}° ${lat >= 0 ? "N" : "S"}, ${Math.abs(lng).toFixed(4)}° ${lng >= 0 ? "E" : "W"}`;
}

function distanceKm([lat1, lng1]: [number, number], [lat2, lng2]: [number, number]): number {
  const R = 6371;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

async function geocode(address: string): Promise<[number, number] | null> {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=gb&q=${encodeURIComponent(address)}`;
  const data = await (await fetch(url)).json();
  if (!data.length) return null;
  return [Number(data[0].lat), Number(data[0].lon)];
}

const NEAREST = 5;
const POWERS = [0, 11, 22, 50];

const TEXT = {
  en: { nearest: "Nearest", showAll: "Show all", showLess: "Show nearest only", all: "All", power: "Power", sorted: "Sorted by distance from" },
  pl: { nearest: "Najbliższa", showAll: "Pokaż wszystkie", showLess: "Pokaż tylko najbliższe", all: "Wszystkie", power: "Moc", sorted: "Posortowane wg odległości od" },
};

export default function ChargersMap() {
  const { t, lang } = useLang();
  const [chargers, setChargers] = useState<Charger[]>([]);
  const [address, setAddress] = useState("");
  const [targetId, setTargetId] = useState(1);
  const [from, setFrom] = useState<[number, number] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [power, setPower] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const x = TEXT[lang];

  useEffect(() => {
    getChargers().then(setChargers).catch((e) => setError(e.message));
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const point = await geocode(address);
      if (!point) setError(t.notFound);
      setFrom(point);
      setShowAll(false);
      if (point) {
        const nearest = chargers
          .filter((c) => COORDS[c.id] && (power === 0 || c.powerKw === power))
          .sort((a, b) => distanceKm(point, COORDS[a.id]) - distanceKm(point, COORDS[b.id]))[0];
        if (nearest) setTargetId(nearest.id);
      }
    } catch {
      setError(t.notFound);
    } finally {
      setLoading(false);
    }
  }

  const gmapsUrl = (id: number) =>
    `https://www.google.com/maps/dir/?api=1&travelmode=driving&origin=${encodeURIComponent(address)}&destination=${COORDS[id].join(",")}`;

  const list = useMemo(() => {
    const filtered = chargers.filter((c) => COORDS[c.id] && (power === 0 || c.powerKw === power));
    if (!from) return filtered;
    return [...filtered].sort((a, b) => distanceKm(from, COORDS[a.id]) - distanceKm(from, COORDS[b.id]));
  }, [chargers, from, power]);
  const visible = from && !showAll ? list.slice(0, NEAREST) : list;

  const km = from && COORDS[targetId] ? Math.round(distanceKm(from, COORDS[targetId])) : null;

  return (
    <section className="card" data-label="MAP">
      <h2>{t.mapTitle}</h2>

      <div className="map-layout">
        <RealMap chargers={list} coords={COORDS} selected={targetId} onSelect={setTargetId} from={from} />

        <div className="map-side">
          <form onSubmit={handleSubmit} className="row">
            <label className="grow">
              {t.yourAddress}
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={t.addressPlaceholder}
                required
              />
            </label>
            <button type="submit" disabled={loading}>{loading ? t.routing : t.route}</button>
          </form>

          <div className="power-filter mono" role="group" aria-label={x.power}>
            <span>{x.power}:</span>
            {POWERS.map((p) => (
              <button
                key={p}
                type="button"
                className={p === power ? "active" : ""}
                onClick={() => setPower(p)}
              >
                {p === 0 ? x.all : `${p} kW`}
              </button>
            ))}
          </div>

          {from && <p className="muted mono sorted-note">{x.sorted}: {address}</p>}

          <ul className="charger-pick">
            {visible.map((c, i) => (
              <li key={c.id}>
                <button
                  type="button"
                  className={c.id === targetId ? "active" : ""}
                  onClick={() => setTargetId(c.id)}
                >
                  <span className="pick-letter">{c.name.slice(-1)}</span>
                  <span className="pick-body">
                    <strong>
                      {chargerLabel(c.name, lang)}
                      {from && i === 0 && <em className="nearest-badge">{x.nearest}</em>}
                    </strong>
                    <span>{c.location} · {c.powerKw} kW</span>
                    {from ? (
                      <span className="coords">{Math.round(distanceKm(from, COORDS[c.id]))} km</span>
                    ) : (
                      <span className="coords">{formatCoords(COORDS[c.id])}</span>
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {from && list.length > NEAREST && (
            <button type="button" className="link-btn" onClick={() => setShowAll(!showAll)}>
              {showAll ? x.showLess : `${x.showAll} (${list.length})`}
            </button>
          )}

          {error && <p className="error">{error}</p>}
          {km !== null && (
            <p className="route-info">
              {t.distance}: <b>{km} km</b>
            </p>
          )}
          {from && COORDS[targetId] && (
            <a className="gmaps" href={gmapsUrl(targetId)} target="_blank" rel="noreferrer">
              {t.gmaps}
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
