import { useEffect, useMemo, useState } from "react";
import {
  ApiError, createReservation, deleteReservation, getBusySlots, getChargers, getMyReservations,
  type BusySlot, type Charger, type ChargingWindow, type Reservation,
} from "../api";
import { chargerLabel, formatLocal, useLang } from "../i18n";
import { fromUkInput, toUkInput, ukDayStarts, ukHourOfDay, UK_TZ } from "../ukTime";

const HOUR = 3_600_000;
const DAYS = 7;

const TEXT = {
  en: {
    step1: "1. Pick a charger",
    searchPh: "Search by city or code, e.g. Leeds or LDN-03",
    onMap: "Show on map",
    step2: "2. Click a start hour",
    step3: "3. Confirm",
    free: "Free",
    taken: "Taken",
    yours: "Yours",
    chosen: "Your choice",
    best: "Cleanest window",
    hint: "All times are UK time (Europe/London).",
    summary: "You are booking",
    pickFirst: "Pick a start hour in the calendar first.",
  },
  pl: {
    step1: "1. Wybierz ładowarkę",
    searchPh: "Szukaj po mieście lub kodzie, np. Leeds albo LDN-03",
    onMap: "Pokaż na mapie",
    step2: "2. Kliknij godzinę startu",
    step3: "3. Potwierdź",
    free: "Wolne",
    taken: "Zajęte",
    yours: "Twoje",
    chosen: "Twój wybór",
    best: "Najczystsze okno",
    hint: "Wszystkie godziny w czasie brytyjskim (UK).",
    summary: "Rezerwujesz",
    pickFirst: "Najpierw kliknij godzinę startu w kalendarzu.",
  },
};

function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number) {
  return aStart < bEnd && bStart < aEnd;
}

type Props = {
  prefill: ChargingWindow | null;
  best?: ChargingWindow | null;
  selectedId: number;
  onSelect: (id: number) => void;
};

type SavedForm = { start: string; duration: number };

function loadForm(): SavedForm | null {
  try {
    return JSON.parse(localStorage.getItem("bookingForm") ?? "null") as SavedForm | null;
  } catch {
    return null;
  }
}

export default function Reservations({ prefill, best, selectedId, onSelect }: Props) {
  const { t, locale, lang } = useLang();
  const x = TEXT[lang];
  const [chargers, setChargers] = useState<Charger[]>([]);
  const [busy, setBusy] = useState<BusySlot[]>([]);
  const [mine, setMine] = useState<Reservation[]>([]);

  const [saved] = useState(loadForm);
  const chargerId = selectedId;
  const [query, setQuery] = useState("");
  const [start, setStart] = useState(() =>
    saved && fromUkInput(saved.start) > Date.now() ? saved.start : "",
  );
  const [duration, setDuration] = useState(saved?.duration ?? 2);

  useEffect(() => {
    localStorage.setItem("bookingForm", JSON.stringify({ start, duration }));
  }, [start, duration]);
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  async function reload() {
    const [c, b, m] = await Promise.all([getChargers(), getBusySlots(), getMyReservations()]);
    setChargers(c);
    setBusy(b);
    setMine(m);
  }

  useEffect(() => {
    Promise.all([getChargers(), getBusySlots(), getMyReservations()])
      .then(([c, b, m]) => {
        setChargers(c);
        setBusy(b);
        setMine(m);
      })
      .catch((e) => setMessage({ type: "error", text: e.message }));
  }, []);

  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const [lastPrefill, setLastPrefill] = useState(prefill);
  if (prefill !== lastPrefill) {
    setLastPrefill(prefill);
    if (prefill) {
      setStart(toUkInput(new Date(prefill.start).getTime()));
      const hours = (new Date(prefill.end).getTime() - new Date(prefill.start).getTime()) / HOUR;
      setDuration(Math.round(hours));
      setMessage(null);
    }
  }

  useEffect(() => {
    if (prefill) document.getElementById("reserve")?.scrollIntoView({ behavior: "smooth" });
  }, [prefill]);

  const days = useMemo(() => ukDayStarts(DAYS), []);

  const current = chargers.find((c) => c.id === chargerId);
  const q = query.trim().toLowerCase();
  const matches = q
    ? chargers.filter((c) => `${c.name} ${c.location}`.toLowerCase().includes(q)).slice(0, 8)
    : [];

  const selStart = start ? fromUkInput(start) : NaN;
  const selEnd = selStart + duration * HOUR;
  const bestStart = best ? new Date(best.start).getTime() : NaN;
  const bestEnd = best ? new Date(best.end).getTime() : NaN;

  const slotsHere = busy
    .filter((s) => s.chargerId === chargerId)
    .map((s) => {
      const a = new Date(s.startsAt).getTime();
      const b = new Date(s.endsAt).getTime();
      const isMine = mine.some(
        (r) => r.chargerId === s.chargerId && new Date(r.startsAt).getTime() === a,
      );
      return { a, b, isMine };
    });

  function cellState(cellStart: number) {
    const cellEnd = cellStart + HOUR;
    const slot = slotsHere.find((s) => overlaps(cellStart, cellEnd, s.a, s.b));
    if (slot) return slot.isMine ? "mine" : "taken";
    if (cellEnd <= now) return "past";
    return "free";
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    if (!start) {
      setMessage({ type: "error", text: x.pickFirst });
      return;
    }
    try {
      await createReservation(chargerId, new Date(fromUkInput(start)).toISOString(), duration);
      setMessage({ type: "ok", text: t.created });
      setStart("");
      await reload();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setMessage({ type: "error", text: t.conflict });
      } else {
        setMessage({ type: "error", text: (err as Error).message });
      }
    }
  }

  async function handleDelete(id: number) {
    await deleteReservation(id);
    await reload();
  }

  const chargerName = (id: number) => {
    const c = chargers.find((ch) => ch.id === id);
    return c ? chargerLabel(c.name, lang) : `#${id}`;
  };
  const range = (a: string, b: string) => `${formatLocal(a, locale)} – ${formatLocal(b, locale)}`;
  const hours = Array.from({ length: 24 }, (_, h) => h);
  const stateName = { free: x.free, taken: x.taken, mine: x.yours, past: "" };

  return (
    <section className="card" id="reserve" data-label="BOOK">
      <h2>{t.reserveTitle}</h2>

      <h3 className="step">{x.step1}</h3>
      <div className="ch-search">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={x.searchPh}
          aria-label={x.searchPh}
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
                  <b>{chargerLabel(c.name, lang)}</b> {c.location} · {c.powerKw} kW
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {current && (
        <div className="ch-current">
          <span className="ch-code">{chargerLabel(current.name, lang)}</span>
          <span className="ch-text">
            <strong>{current.location}</strong>
            <small>{current.powerKw} kW</small>
          </span>
          <a href="#map" className="text-btn">{x.onMap}</a>
        </div>
      )}

      <h3 className="step">{x.step2} <span className="muted hint">{x.hint}</span></h3>
      <div className="week-wrap">
        <div className="week">
          <div className="wk-corner" />
          {days.map((d) => (
            <div key={d} className="wk-day">
              {new Date(d + 12 * HOUR).toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "numeric", timeZone: UK_TZ })}
            </div>
          ))}
          {hours.map((h) => (
            <div key={h} className="wk-row">
              <div className="wk-hour">{String(h).padStart(2, "0")}:00</div>
              {days.map((d) => {
                const cs = ukHourOfDay(d, h);
                const state = cellState(cs);
                const selected = !Number.isNaN(selStart) && overlaps(cs, cs + HOUR, selStart, selEnd);
                const isBest = !Number.isNaN(bestStart) && overlaps(cs, cs + HOUR, bestStart, bestEnd);
                const label = new Date(cs).toLocaleString(locale, {
                  weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: UK_TZ,
                });
                return (
                  <button
                    key={d}
                    type="button"
                    className={`wk-cell ${state}${selected ? " sel" : ""}${isBest ? " best" : ""}`}
                    disabled={state !== "free"}
                    title={`${label} ${stateName[state]}`}
                    aria-label={`${label} ${stateName[state]}`}
                    onClick={() => {
                      setStart(toUkInput(cs));
                      setMessage(null);
                    }}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <div className="wk-legend mono">
        <span><i className="free" /> {x.free}</span>
        <span><i className="taken" /> {x.taken}</span>
        <span><i className="mine" /> {x.yours}</span>
        <span><i className="sel" /> {x.chosen}</span>
        {best && <span><i className="best" /> {x.best} ({best.cleanEnergyPercent}%)</span>}
      </div>

      <h3 className="step">{x.step3}</h3>
      <form onSubmit={handleSubmit} className="row">
        <label>
          {t.start}
          <input type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} />
        </label>
        <label>
          {t.duration}
          <select value={duration} onChange={(e) => setDuration(Number(e.target.value))}>
            {[1, 2, 3, 4, 5, 6].map((h) => (
              <option key={h} value={h}>{h} h</option>
            ))}
          </select>
        </label>
        <button type="submit">{t.reserve}</button>
      </form>
      {start && !Number.isNaN(selStart) && (
        <p className="summary mono">
          {x.summary}: <b>{chargerName(chargerId)}</b> · {range(new Date(selStart).toISOString(), new Date(selEnd).toISOString())}
        </p>
      )}

      {message && <p className={message.type}>{message.text}</p>}

      <h3 className="step">{t.mine}</h3>
      {mine.length === 0 ? (
        <p className="muted">{t.none}</p>
      ) : (
        <ul className="mine">
          {[...mine]
            .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
            .map((r) => (
              <li key={r.id}>
                <span><b>{chargerName(r.chargerId)}</b> · {range(r.startsAt, r.endsAt)}</span>
                <button type="button" onClick={() => handleDelete(r.id)}>{t.cancel}</button>
              </li>
            ))}
        </ul>
      )}
    </section>
  );
}
