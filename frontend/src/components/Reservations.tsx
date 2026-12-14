import { useEffect, useState } from "react";
import {
  ApiError, createReservation, deleteReservation, getBusySlots, getChargers, getMyReservations,
  type BusySlot, type Charger, type ChargingWindow, type Reservation,
} from "../api";
import { chargerLabel, formatLocal, useLang } from "../i18n";
import { COORDS, formatCoords } from "./ChargersMap";



function toInputValue(iso: string): string {
  const d = new Date(iso);
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

type Props = { prefill: ChargingWindow | null };

export default function Reservations({ prefill }: Props) {
  const { t, locale, lang } = useLang();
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
    setStart(toInputValue(prefill.start));
    const hours = (new Date(prefill.end).getTime() - new Date(prefill.start).getTime()) / 3_600_000;
    setDuration(Math.round(hours));
    document.getElementById("reserve")?.scrollIntoView({ behavior: "smooth" });
  }, [prefill]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    try {

      await createReservation(chargerId, new Date(start).toISOString(), duration);
      setMessage({ type: "ok", text: t.created });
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

  return (
    <section className="card" id="reserve" data-label="BOOK">
      <h2>{t.reserveTitle}</h2>

      <ul className="chargers">
        {chargers.map((c) => {
          const slots = busy.filter((s) => s.chargerId === c.id);
          return (
            <li key={c.id}>
              <strong>{chargerLabel(c.name, lang)}</strong>
              {COORDS[c.id] && <div className="coords">{formatCoords(COORDS[c.id])}</div>}
              <div className="muted">{c.location} · {c.powerKw} kW</div>
              {slots.length > 0 && (
                <div className="busy">
                  {t.busy}: {slots.map((s) => range(s.startsAt, s.endsAt)).join(", ")}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <form onSubmit={handleSubmit} className="row">
        <label>
          {t.charger}
          <select value={chargerId} onChange={(e) => setChargerId(Number(e.target.value))}>
            {chargers.map((c) => (
              <option key={c.id} value={c.id}>{chargerLabel(c.name, lang)}</option>
            ))}
          </select>
        </label>
        <label>
          {t.start}
          <input type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} required />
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

      {message && <p className={message.type}>{message.text}</p>}

      <h3>{t.mine}</h3>
      {mine.length === 0 ? (
        <p className="muted">{t.none}</p>
      ) : (
        <ul className="mine">
          {mine.map((r) => (
            <li key={r.id}>
              <span>{chargerName(r.chargerId)}: {range(r.startsAt, r.endsAt)}</span>
              <button type="button" onClick={() => handleDelete(r.id)}>{t.cancel}</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
