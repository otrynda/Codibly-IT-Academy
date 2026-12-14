import { useEffect, useMemo, useRef, useState } from "react";
import { chargerPosition, type Charger } from "../../api";
import { Loading, Skeleton } from "../../components/ui/Skeleton";
import { POWER_FILTERS } from "../../lib/constants";
import { useLang } from "../../i18n";
import RealMap from "./RealMap";

type LatLng = [number, number];
type MappedCharger = Charger & { position: LatLng };

const FIRST = 10;
const PAGE = 10;
const SKELETON_ROWS = [0, 1, 2, 3, 4, 5];

function distanceKm([lat1, lng1]: LatLng, [lat2, lng2]: LatLng): number {
  const R = 6371;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

async function geocode(address: string): Promise<LatLng | null> {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=gb&q=${encodeURIComponent(address)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Nominatim responded with ${res.status}`);
  const data = (await res.json()) as { lat: string; lon: string }[];
  if (!data.length) return null;
  return [Number(data[0].lat), Number(data[0].lon)];
}

type Props = { chargers: Charger[]; loading: boolean; selectedId: number; onSelect: (id: number) => void };

export default function ChargersMap({ chargers, loading: chargersLoading, selectedId, onSelect }: Props) {
  const { t } = useLang();
  const [address, setAddress] = useState("");
  const [from, setFrom] = useState<LatLng | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [power, setPower] = useState<number>(0);
  const [showAll, setShowAll] = useState(false);
  const [limit, setLimit] = useState(FIRST);
  const sentinel = useRef<HTMLLIElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);

  const mapped = useMemo(
    () =>
      chargers.flatMap((c): MappedCharger[] => {
        const position = chargerPosition(c);
        return position ? [{ ...c, position }] : [];
      }),
    [chargers],
  );

  const list = useMemo(() => {
    const filtered = mapped.filter((c) => power === 0 || c.powerKw === power);
    if (!from) return filtered.sort((a, b) => a.name.localeCompare(b.name));
    return filtered.sort((a, b) => distanceKm(from, a.position) - distanceKm(from, b.position));
  }, [mapped, from, power]);

  const visible = list.slice(0, showAll ? limit : FIRST);
  const selected = mapped.find((c) => c.id === selectedId);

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
      setFrom(point);
      setShowAll(false);
      setLimit(FIRST);
      listRef.current?.scrollTo({ top: 0 });
      if (!point) {
        setError(t.notFound);
        return;
      }
      const nearest = mapped
        .filter((c) => power === 0 || c.powerKw === power)
        .sort((a, b) => distanceKm(point, a.position) - distanceKm(point, b.position))[0];
      if (nearest) onSelect(nearest.id);
    } catch {
      setError(t.networkError);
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

  const gmapsUrl = (position: LatLng) =>
    `https://www.google.com/maps/dir/?api=1&travelmode=driving&origin=${encodeURIComponent(address)}&destination=${position.join(",")}`;

  return (
    <section className="card" id="map" data-label="MAP">
      <h2>{t.mapTitle}</h2>

      <div className="map-layout">
        <RealMap chargers={list} selected={selectedId} onSelect={onSelect} from={from} />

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
            <button type="submit" disabled={loading}>
              {loading ? t.routing : t.route}
            </button>
          </form>

          <div className="power-filter mono" role="group" aria-label={t.power}>
            <span>{t.power}:</span>
            {POWER_FILTERS.map((p) => (
              <button
                key={p}
                type="button"
                className={p === power ? "active" : ""}
                aria-pressed={p === power}
                onClick={() => setPower(p)}
              >
                {p === 0 ? t.all : `${p} kW`}
              </button>
            ))}
          </div>

          <p className="muted mono sorted-note">
            {chargersLoading ? (
              <Skeleton width="85%" />
            ) : from ? (
              <>
                {t.sortedBy}: {address} ·{" "}
                <button type="button" className="text-btn" onClick={clearSearch}>
                  {t.clear}
                </button>
              </>
            ) : (
              t.chargersCount(list.length)
            )}
          </p>

          {chargersLoading ? (
            <Loading label={t.chargersLoading}>
              <ul className="charger-pick" aria-hidden="true">
                {SKELETON_ROWS.map((i) => (
                  <li key={i} className="pick-skeleton">
                    <Skeleton width="7em" className="pick-skeleton-name" />
                    <Skeleton width="65%" />
                  </li>
                ))}
              </ul>
            </Loading>
          ) : (
            <ul className={`charger-pick${showAll ? " scrolling" : ""}`} ref={listRef}>
              {visible.map((c, i) => (
                <li key={c.id} id={`pick-${c.id}`}>
                  <button
                    type="button"
                    className={c.id === selectedId ? "active" : ""}
                    aria-pressed={c.id === selectedId}
                    onClick={() => onSelect(c.id)}
                  >
                    <span className="pick-body">
                      <strong>
                        {c.name}
                        {from && i === 0 && <em className="nearest-badge">{t.nearest}</em>}
                      </strong>
                      <span>
                        {c.location} · {c.powerKw} kW
                      </span>
                    </span>
                    {from && <span className="pick-km mono">{Math.round(distanceKm(from, c.position))} km</span>}
                  </button>
                </li>
              ))}
              {showAll && visible.length < list.length && <li ref={sentinel} className="sentinel" />}
            </ul>
          )}
          {!showAll && list.length > FIRST && (
            <button type="button" className="link-btn" onClick={() => setShowAll(true)}>
              {t.showAll} ({list.length})
            </button>
          )}

          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          {from && selected && (
            <>
              <p className="route-info">
                {t.distance}: <b>{Math.round(distanceKm(from, selected.position))} km</b>
              </p>
              <a className="gmaps" href={gmapsUrl(selected.position)} target="_blank" rel="noreferrer">
                {t.gmaps}
              </a>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
