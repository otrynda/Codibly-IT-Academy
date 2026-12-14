import { useEffect, useState } from "react";
import {
  ApiError, createReservation, deleteReservation, getBusySlots, getChargers, getMyReservations,
  type BusySlot, type Charger, type ChargingWindow, type Reservation,
} from "../api";
import { formatLocal } from "./BestWindow";

// Pole daty (datetime-local) chce "2026-12-15T01:00" w czasie LOKALNYM, bez strefy.
// Ta funkcja zamienia czas ISO (UTC) na taki format.
function toInputValue(iso: string): string {
  const d = new Date(iso);
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

type Props = { prefill: ChargingWindow | null };

export default function Reservations({ prefill }: Props) {
  const [chargers, setChargers] = useState<Charger[]>([]);
  const [busy, setBusy] = useState<BusySlot[]>([]);
  const [mine, setMine] = useState<Reservation[]>([]);

  const [chargerId, setChargerId] = useState(1);
  const [start, setStart] = useState("");
  const [duration, setDuration] = useState(2);
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  // Pobiera wszystko na nowo (po starcie, po dodaniu i po usunieciu)
  async function reload() {
    const [c, b, m] = await Promise.all([getChargers(), getBusySlots(), getMyReservations()]);
    setChargers(c);
    setBusy(b);
    setMine(m);
  }

  useEffect(() => {
    reload().catch((e) => setMessage({ type: "error", text: e.message }));
  }, []);

  // Gdy ktos kliknie "Reserve" w BestWindow, wpisujemy okno do formularza
  useEffect(() => {
    if (!prefill) return;
    setStart(toInputValue(prefill.start));
    const hours = (new Date(prefill.end).getTime() - new Date(prefill.start).getTime()) / 3_600_000;
    setDuration(Math.round(hours));
  }, [prefill]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    try {
      // new Date("2026-12-15T01:00") czyta to jako czas lokalny, toISOString() daje UTC dla backendu
      await createReservation(chargerId, new Date(start).toISOString(), duration);
      setMessage({ type: "ok", text: "Reservation created!" });
      await reload();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setMessage({ type: "error", text: "This charger is already booked at that time. Pick another time or charger." });
      } else {
        setMessage({ type: "error", text: (err as Error).message });
      }
    }
  }

  async function handleDelete(id: number) {
    await deleteReservation(id);
    await reload();
  }

  const chargerName = (id: number) => chargers.find((c) => c.id === id)?.name ?? `#${id}`;

  return (
    <section className="card">
      <h2>Reserve a charger</h2>

      <ul className="chargers">
        {chargers.map((c) => {
          const slots = busy.filter((s) => s.chargerId === c.id);
          return (
            <li key={c.id}>
              <strong>{c.name}</strong> · {c.location} · {c.powerKw} kW
              {slots.length > 0 && (
                <div className="busy">
                  Busy: {slots.map((s) => `${formatLocal(s.startsAt)} – ${formatLocal(s.endsAt)}`).join(", ")}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <form onSubmit={handleSubmit} className="row">
        <label>
          Charger
          <select value={chargerId} onChange={(e) => setChargerId(Number(e.target.value))}>
            {chargers.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </label>
        <label>
          Start
          <input type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} required />
        </label>
        <label>
          Duration
          <select value={duration} onChange={(e) => setDuration(Number(e.target.value))}>
            {[1, 2, 3, 4, 5, 6].map((h) => (
              <option key={h} value={h}>{h} h</option>
            ))}
          </select>
        </label>
        <button type="submit">Reserve</button>
      </form>

      {message && <p className={message.type}>{message.text}</p>}

      <h3>My reservations</h3>
      {mine.length === 0 ? (
        <p className="muted">No reservations yet.</p>
      ) : (
        <ul className="mine">
          {mine.map((r) => (
            <li key={r.id}>
              {chargerName(r.chargerId)}: {formatLocal(r.startsAt)} – {formatLocal(r.endsAt)}
              <button type="button" onClick={() => handleDelete(r.id)}>Cancel</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
