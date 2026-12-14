import { useEffect, useMemo, useRef, useState } from "react";
import { getChargers, type Charger } from "../api";
import { chargerLabel, useLang } from "../i18n";
import { COORDS } from "../chargerCoords";
import RealMap from "./RealMap";

export { COORDS };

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

const FIRST = 10;
const PAGE = 10;
const POWERS = [0, 11, 22, 50, 150];

const TEXT = {
  en: {
    nearest: "Nearest", showAll: "Show all", all: "All", power: "Power",
    sorted: "Sorted by distance from", count: "chargers, A-Z. Enter an address above to see the 10 nearest.", clear: "Clear",
  },
  pl: {
    nearest: "Najbliższa", showAll: "Pokaż wszystkie", all: "Wszystkie", power: "Moc",
    sorted: "Posortowane wg odległości od", count: "ładowarek, alfabetycznie. Wpisz adres wyżej, aby zobaczyć 10 najbliższych.", clear: "Wyczyść",
  },
};

type Props = { selectedId: number; onSelect: (id: number) => void };

export default function ChargersMap({ selectedId, onSelect }: Props) {
  const { t, lang } = useLang();
  const x = TEXT[lang];
  const [chargers, setChargers] = useState<Charger[]>([]);
  const [address, setAddress] = useState("");
  const [from, setFrom] = useState<[number, number] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [power, setPower] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const [limit, setLimit] = useState(FIRST);
  const sentinel = useRef<HTMLLIElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);

  useEffect(() => {
    getChargers().then(setChargers).catch((e) => setError(e.message));
  }, []);

  const list = useMemo(() => {
    const filtered = chargers.filter((c) => COORDS[c.id] && (power === 0 || c.powerKw === power));
    if (!from) return [...filtered].sort((a, b) => a.name.localeCompare(b.name));
    return [...filtered].sort((a, b) => distanceKm(from, COORDS[a.id]) - distanceKm(from, COORDS[b.id]));
  }, [chargers, from, power]);

  const visible = list.slice(0, showAll ? limit : FIRST);

  useEffect(() => {
    if (!showAll || !sentinel.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) setLimit((l) => l + PAGE);
      },
      { root: listRef.current, rootMargin: "80px" },
    );
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [showAll, visible.length]);

  useEffect(() => {
    document.getElementById(`pick-${selectedId}`)?.scrollIntoView({ block: "nearest" });
  }, [selectedId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const point = await geocode(address);
      if (!point) setError(t.notFound);
      setFrom(point);
      setShowAll(false);
      setLimit(FIRST);
      listRef.current?.scrollTo({ top: 0 });
      if (point) {
        const nearest = chargers
          .filter((c) => COORDS[c.id] && (power === 0 || c.powerKw === power))
          .sort((a, b) => distanceKm(point, COORDS[a.id]) - distanceKm(point, COORDS[b.id]))[0];
        if (nearest) onSelect(nearest.id);
      }
    } catch {
      setError(t.notFound);
    } finally {
      setLoading(false);
    }
  }

  function clearSearch() {
    setFrom(null);
    setAddress("");
    setShowAll(false);
    setLimit(FIRST);
  }

  const gmapsUrl = (id: number) =>
    `https://www.google.com/maps/dir/?api=1&travelmode=driving&origin=${encodeURIComponent(address)}&destination=${COORDS[id].join(",")}`;

  const km = from && COORDS[selectedId] ? Math.round(distanceKm(from, COORDS[selectedId])) : null;

  return (
    <section className="card" id="map" data-label="MAP">
      <h2>{t.mapTitle}</h2>

      <div className="map-layout">
        <RealMap chargers={list} coords={COORDS} selected={selectedId} onSelect={onSelect} from={from} />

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
              <button key={p} type="button" className={p === power ? "active" : ""} onClick={() => setPower(p)}>
                {p === 0 ? x.all : `${p} kW`}
              </button>
            ))}
          </div>

          <p className="muted mono sorted-note">
            {from ? (
              <>
                {x.sorted}: {address} ·{" "}
                <button type="button" className="text-btn" onClick={clearSearch}>{x.clear}</button>
              </>
            ) : (
              `${list.length} ${x.count}`
            )}
          </p>

          <ul className={`charger-pick${showAll ? " scrolling" : ""}`} ref={listRef}>
            {visible.map((c, i) => (
              <li key={c.id} id={`pick-${c.id}`}>
                <button
                  type="button"
                  className={c.id === selectedId ? "active" : ""}
                  onClick={() => onSelect(c.id)}
                >
                  <span className="pick-body">
                    <strong>
                      {chargerLabel(c.name, lang)}
                      {from && i === 0 && <em className="nearest-badge">{x.nearest}</em>}
                    </strong>
                    <span>{c.location} · {c.powerKw} kW</span>
                  </span>
                  {from && (
                    <span className="pick-km mono">{Math.round(distanceKm(from, COORDS[c.id]))} km</span>
                  )}
                </button>
              </li>
            ))}
            {showAll && visible.length < list.length && <li ref={sentinel} className="sentinel" />}
          </ul>
          {!showAll && list.length > FIRST && (
            <button type="button" className="link-btn" onClick={() => setShowAll(true)}>
              {x.showAll} ({list.length})
            </button>
          )}

          {error && <p className="error">{error}</p>}
          {km !== null && (
            <p className="route-info">
              {t.distance}: <b>{km} km</b>
            </p>
          )}
          {from && COORDS[selectedId] && (
            <a className="gmaps" href={gmapsUrl(selectedId)} target="_blank" rel="noreferrer">
              {t.gmaps}
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
