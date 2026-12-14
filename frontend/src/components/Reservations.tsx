import { useEffect, useMemo, useState } from "react";
import {
  ApiError, createReservation, deleteReservation, getBusySlots, getChargers, getMyReservations,
  type BusySlot, type Charger, type ChargingWindow, type Reservation,
} from "../api";
import { chargerLabel, formatLocal, useLang } from "../i18n";

const HOUR = 3_600_000;
const DAYS = 7;

const TEXT = {
  en: {
    step1: "1. Pick a charger",
    step2: "2. Click a start hour",
    step3: "3. Confirm",
    free: "Free",
    taken: "Taken",
    yours: "Yours",
    chosen: "Your choice",
    hint: "Times are in your local time zone.",
    summary: "You are booking",
    pickFirst: "Pick a start hour in the calendar first.",
  },
  pl: {
    step1: "1. Wybierz ładowarkę",
    step2: "2. Kliknij godzinę startu",
    step3: "3. Potwierdź",
    free: "Wolne",
    taken: "Zajęte",
    yours: "Twoje",
    chosen: "Twój wybór",
    hint: "Godziny są w Twojej strefie czasowej.",
    summary: "Rezerwujesz",
    pickFirst: "Najpierw kliknij godzinę startu w kalendarzu.",
  },
};

function toInputValue(date: Date): string {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number) {
  return aStart < bEnd && bStart < aEnd;
}

type Props = { prefill: ChargingWindow | null };

export default function Reservations({ prefill }: Props) {
  const { t, locale, lang } = useLang();
  const x = TEXT[lang];
  const [chargers, setChargers] = useState<Charger[]>([]);
  const [busy, setBusy] = useState<BusySlot[]>([]);
  const [mine, setMine] = useState<Reservation[]>([]);

  const [chargerId, setChargerId] = useState(1);
  const [start, setStart] = useState("");
  const [duration, setDuration] = useState(2);
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  async function reload() {
    const [c, b, m] = await Promise.all([getChargers(), getBusySlots(), getMyReservations()]);
    setChargers(c);
    setBusy(b);
    setMine(m);
  }

  useEffect(() => {
    reload().catch((e) => setMessage({ type: "error", text: e.message }));
  }, []);

  useEffect(() => {
    if (!prefill) return;
    setStart(toInputValue(new Date(prefill.start)));
    const hours = (new Date(prefill.end).getTime() - new Date(prefill.start).getTime()) / HOUR;
    setDuration(Math.round(hours));
    setMessage(null);
    document.getElementById("reserve")?.scrollIntoView({ behavior: "smooth" });
  }, [prefill]);

  const days = useMemo(() => {
    const list: Date[] = [];
    for (let i = 0; i < DAYS; i++) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() + i);
      list.push(d);
    }
    return list;
  }, []);

  const now = Date.now();
  const selStart = start ? new Date(start).getTime() : NaN;
  const selEnd = selStart + duration * HOUR;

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
      await createReservation(chargerId, new Date(start).toISOString(), duration);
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
      <div className="ch-tabs">
        {chargers.map((c, i) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={c.id === chargerId}
            className={c.id === chargerId ? "active" : ""}
            onClick={() => setChargerId(c.id)}
          >
            <span className="letter">{String.fromCharCode(65 + i)}</span>
            <span className="ch-text">
              <strong>{chargerLabel(c.name, lang)}</strong>
              <small>{c.location} · {c.powerKw} kW</small>
            </span>
          </button>
        ))}
      </div>

      <h3 className="step">{x.step2} <span className="muted hint">{x.hint}</span></h3>
      <div className="week-wrap">
        <div className="week">
          <div className="wk-corner" />
          {hours.map((h) => (
            <div key={h} className="wk-hour">{h % 3 === 0 ? String(h).padStart(2, "0") : ""}</div>
          ))}
          {days.map((d) => (
            <div key={d.toISOString()} className="wk-row">
              <div className="wk-day">
                {d.toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "numeric" })}
              </div>
              {hours.map((h) => {
                const cell = new Date(d);
                cell.setHours(h);
                const cs = cell.getTime();
                const state = cellState(cs);
                const selected = !Number.isNaN(selStart) && overlaps(cs, cs + HOUR, selStart, selEnd);
                const label = cell.toLocaleString(locale, {
                  weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
                });
                return (
                  <button
                    key={h}
                    type="button"
                    className={`wk-cell ${state}${selected ? " sel" : ""}`}
                    disabled={state !== "free"}
                    title={`${label} ${stateName[state]}`}
                    aria-label={`${label} ${stateName[state]}`}
                    onClick={() => {
                      setStart(toInputValue(cell));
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
