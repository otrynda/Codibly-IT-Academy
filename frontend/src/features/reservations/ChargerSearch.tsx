import { useState } from "react";
import type { Charger } from "../../api";
import { Skeleton } from "../../components/ui/Skeleton";
import { useLang } from "../../i18n";

const MAX_SUGGESTIONS = 8;

type Props = {
  chargers: Charger[];
  current: Charger | undefined;
  loading: boolean;
  onSelect: (id: number) => void;
};

export default function ChargerSearch({ chargers, current, loading, onSelect }: Props) {
  const { t } = useLang();
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const matches = q
    ? chargers.filter((c) => `${c.name} ${c.location}`.toLowerCase().includes(q)).slice(0, MAX_SUGGESTIONS)
    : [];

  return (
    <>
      <div className="ch-search">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.searchPlaceholder}
          aria-label={t.searchPlaceholder}
        />
        {matches.length > 0 && (
          <ul className="ch-suggest">
            {matches.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => {
                    onSelect(c.id);
                    setQuery("");
                  }}
                >
                  <b>{c.name}</b> {c.location} · {c.powerKw} kW
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {loading && (
        <div className="ch-current" aria-hidden="true">
          <Skeleton shape="block" width="4.5em" height="1.9em" />
          <span className="ch-text">
            <Skeleton width="55%" />
            <Skeleton width="5em" />
          </span>
        </div>
      )}
      {!loading && current && (
        <div className="ch-current">
          <span className="ch-code">{current.name}</span>
          <span className="ch-text">
            <strong>{current.location}</strong>
            <small>{current.powerKw} kW</small>
          </span>
          <a href="#map" className="text-btn">
            {t.showOnMap}
          </a>
        </div>
      )}
    </>
  );
}
