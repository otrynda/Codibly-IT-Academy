import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ApiError, createReservation, deleteReservation, type Charger, type ChargingWindow } from "../../api";
import { DURATION_OPTIONS, HOUR_MS, MINUTE_MS } from "../../lib/constants";
import { errorMessage, formatLocal, useLang } from "../../i18n";
import { readJson } from "../../lib/storage";
import { fromUkInput, toUkInput } from "../../lib/ukTime";
import ErrorText from "../../components/ui/ErrorText";
import { Loading } from "../../components/ui/Skeleton";
import BookingForm from "./BookingForm";
import ChargerSearch from "./ChargerSearch";
import MyReservations, { MyReservationsSkeleton } from "./MyReservations";
import WeekCalendar, { WeekCalendarSkeleton } from "./WeekCalendar";
import { useReservations } from "./useReservations";

export type WindowRequest = { window: ChargingWindow; id: number };

type Message = { type: "ok" | "error"; text: string };
type SavedForm = { start: string; duration: number };

function isSavedForm(value: unknown): value is SavedForm {
  const form = value as SavedForm | null;
  return (
    typeof form?.start === "string" && DURATION_OPTIONS.includes(form?.duration as (typeof DURATION_OPTIONS)[number])
  );
}

function loadForm(): SavedForm {
  const saved = readJson("bookingForm", isSavedForm);
  return {
    start: saved && fromUkInput(saved.start) > Date.now() ? saved.start : "",
    duration: saved?.duration ?? 2,
  };
}

function closestDuration(hours: number): number {
  return DURATION_OPTIONS.reduce((best, h) => (Math.abs(h - hours) < Math.abs(best - hours) ? h : best));
}

type Props = {
  chargers: Charger[];
  chargersLoading: boolean;
  chargersError: unknown;
  windowRequest: WindowRequest | null;
  best: ChargingWindow | null;
  selectedId: number;
  onSelect: (id: number) => void;
};

export default function Reservations({
  chargers,
  chargersLoading,
  chargersError,
  windowRequest,
  best,
  selectedId,
  onSelect,
}: Props) {
  const { t, locale } = useLang();
  const { busy, mine, loading, loadError, reload } = useReservations();
  const sectionRef = useRef<HTMLElement>(null);

  const [initialForm] = useState(loadForm);
  const [start, setStart] = useState(initialForm.start);
  const [duration, setDuration] = useState(initialForm.duration);
  const [message, setMessage] = useState<Message | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    localStorage.setItem("bookingForm", JSON.stringify({ start, duration }));
  }, [start, duration]);

  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), MINUTE_MS);
    return () => clearInterval(timer);
  }, []);

  const [handledRequestId, setHandledRequestId] = useState(windowRequest?.id);
  if (windowRequest && windowRequest.id !== handledRequestId) {
    setHandledRequestId(windowRequest.id);
    const startMs = Date.parse(windowRequest.window.start);
    setStart(toUkInput(startMs));
    setDuration(closestDuration((Date.parse(windowRequest.window.end) - startMs) / HOUR_MS));
    setMessage(null);
  }

  useEffect(() => {
    if (windowRequest) sectionRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [windowRequest]);

  const current = chargers.find((c) => c.id === selectedId);
  const chargerName = (id: number) => chargers.find((c) => c.id === id)?.name ?? `#${id}`;

  const busyHere = useMemo(
    () =>
      busy
        .filter((s) => s.chargerId === selectedId)
        .map((s) => ({ start: Date.parse(s.startsAt), end: Date.parse(s.endsAt), isMine: s.isMine })),
    [busy, selectedId],
  );

  const selStart = start ? fromUkInput(start) : NaN;
  const selection = useMemo(
    () => (Number.isNaN(selStart) ? null : { start: selStart, end: selStart + duration * HOUR_MS }),
    [selStart, duration],
  );
  const bestRange = useMemo(() => (best ? { start: Date.parse(best.start), end: Date.parse(best.end) } : null), [best]);
  const pickCell = useCallback((cellStart: number) => {
    setStart(toUkInput(cellStart));
    setMessage(null);
  }, []);

  async function handleSubmit() {
    setMessage(null);
    if (!selection) {
      setMessage({ type: "error", text: t.pickFirst });
      return;
    }
    setSubmitting(true);
    try {
      await createReservation(selectedId, new Date(selection.start).toISOString(), duration);
    } catch (err) {
      setMessage({ type: "error", text: errorMessage(err, t) });
      if (err instanceof ApiError && err.code === "SLOT_TAKEN") reload().catch(() => {});
      return;
    } finally {
      setSubmitting(false);
    }

    setStart("");
    try {
      await reload();
      setMessage({ type: "ok", text: t.created });
    } catch {
      setMessage({ type: "error", text: t.createdButNotRefreshed });
    }
  }

  async function handleCancel(id: number) {
    setMessage(null);
    try {
      await deleteReservation(id);
      setMessage({ type: "ok", text: t.cancelled });
    } catch (err) {
      setMessage({ type: "error", text: errorMessage(err, t) });
    }
    await reload().catch((err) => setMessage({ type: "error", text: errorMessage(err, t) }));
  }

  return (
    <section className="card" id="reserve" data-label="BOOK" ref={sectionRef}>
      <h2>{t.reserveTitle}</h2>
      <ErrorText error={chargersError ?? loadError} prefix={t.loadFailed} />

      <h3 className="step">{t.step1}</h3>
      <ChargerSearch chargers={chargers} current={current} loading={chargersLoading} onSelect={onSelect} />

      <h3 className="step">
        {t.step2} <span className="muted hint">{t.ukTimeHint}</span>
      </h3>
      {loading ? (
        <Loading label={t.reservationsLoading}>
          <WeekCalendarSkeleton />
        </Loading>
      ) : (
        <WeekCalendar busy={busyHere} now={now} selection={selection} best={bestRange} onPick={pickCell} />
      )}
      <div className="wk-legend mono">
        <span>
          <i className="free" /> {t.free}
        </span>
        <span>
          <i className="taken" /> {t.taken}
        </span>
        <span>
          <i className="mine" /> {t.yours}
        </span>
        <span>
          <i className="sel" /> {t.chosen}
        </span>
        {best && (
          <span>
            <i className="best" /> {t.cleanestWindow} ({best.cleanEnergyPercent}%)
          </span>
        )}
      </div>

      <h3 className="step">{t.step3}</h3>
      <BookingForm
        start={start}
        duration={duration}
        submitting={submitting}
        onStartChange={setStart}
        onDurationChange={setDuration}
        onSubmit={handleSubmit}
      />
      {selection && (
        <p className="summary mono">
          {t.summary}: <b>{chargerName(selectedId)}</b> · {formatLocal(new Date(selection.start).toISOString(), locale)}{" "}
          – {formatLocal(new Date(selection.end).toISOString(), locale)}
        </p>
      )}

      {message && (
        <p className={message.type} role={message.type === "error" ? "alert" : "status"}>
          {message.text}
        </p>
      )}

      <h3 className="step">{t.mine}</h3>
      {loading ? (
        <MyReservationsSkeleton />
      ) : (
        <MyReservations reservations={mine} chargerName={chargerName} onCancel={handleCancel} />
      )}
    </section>
  );
}
