import { memo, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Skeleton } from "../../components/ui/Skeleton";
import { CALENDAR_DAYS, HOUR_MS } from "../../lib/constants";
import { useLang } from "../../i18n";
import { UK_TZ, ukDayStarts, ukHourOfDay, ukParts } from "../../lib/ukTime";
import { cellState, overlaps, type BusyRange, type CellState, type TimeRange } from "./calendar";

const HOURS = Array.from({ length: 24 }, (_, h) => h);
const DAYS = Array.from({ length: CALENDAR_DAYS }, (_, d) => d);
const hourLabel = (h: number) => `${String(h).padStart(2, "0")}:00`;

type GridCell = { start: number; end: number; label: string };
type Grid = { dayLabels: string[]; rows: GridCell[][] };

function buildGrid(firstDay: number, locale: string): Grid {
  const dayFormat = new Intl.DateTimeFormat(locale, {
    weekday: "short",
    day: "numeric",
    month: "numeric",
    timeZone: UK_TZ,
  });
  const cellFormat = new Intl.DateTimeFormat(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: UK_TZ,
  });
  const days = ukDayStarts(CALENDAR_DAYS, firstDay);
  return {
    dayLabels: days.map((d) => dayFormat.format(d + 12 * HOUR_MS)),
    rows: HOURS.map((h) =>
      days.map((d) => {
        const start = ukHourOfDay(d, h);
        return { start, end: start + HOUR_MS, label: cellFormat.format(start) };
      }),
    ),
  };
}

type Props = {
  busy: BusyRange[];
  now: number;
  selection: TimeRange | null;
  best: TimeRange | null;
  onPick: (cellStart: number) => void;
};

function WeekCalendar({ busy, now, selection, best, onPick }: Props) {
  const { t, locale } = useLang();
  const todayStart = ukDayStarts(1, now)[0];
  const grid = useMemo(() => buildGrid(todayStart, locale), [todayStart, locale]);
  const [focus, setFocus] = useState(() => ({ day: 0, hour: ukParts(now).h }));
  const cellRefs = useRef(new Map<string, HTMLButtonElement>());

  const stateName: Record<CellState, string> = { free: t.free, taken: t.taken, mine: t.yours, past: t.past };

  function moveFocus(day: number, hour: number) {
    const next = {
      day: Math.min(CALENDAR_DAYS - 1, Math.max(0, day)),
      hour: Math.min(23, Math.max(0, hour)),
    };
    setFocus(next);
    cellRefs.current.get(`${next.day}-${next.hour}`)?.focus();
  }

  function handleKeyDown(e: KeyboardEvent) {
    const moves: Record<string, [number, number]> = {
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      Home: [0, -24],
      End: [0, 24],
    };
    const move = moves[e.key];
    if (!move) return;
    e.preventDefault();
    moveFocus(focus.day + move[0], focus.hour + move[1]);
  }

  return (
    <div className="week-wrap">
      <div className="week" role="group" aria-label={t.calendarLabel} onKeyDown={handleKeyDown}>
        <div className="wk-corner" />
        {grid.dayLabels.map((label, dayIndex) => (
          <div key={dayIndex} className="wk-day">
            {label}
          </div>
        ))}
        {grid.rows.map((row, h) => (
          <div key={h} className="wk-row">
            <div className="wk-hour">{hourLabel(h)}</div>
            {row.map((cell, dayIndex) => {
              const state = cellState(cell.start, busy, now);
              const selected = selection !== null && overlaps(cell, selection);
              const isBest = best !== null && overlaps(cell, best);
              const label = [cell.label, stateName[state], selected ? t.chosen : "", isBest ? t.cleanestWindow : ""]
                .filter(Boolean)
                .join(" · ");
              return (
                <button
                  key={dayIndex}
                  ref={(el) => {
                    const key = `${dayIndex}-${h}`;
                    if (el) cellRefs.current.set(key, el);
                    else cellRefs.current.delete(key);
                  }}
                  type="button"
                  className={`wk-cell ${state}${selected ? " sel" : ""}${isBest ? " best" : ""}`}
                  tabIndex={focus.day === dayIndex && focus.hour === h ? 0 : -1}
                  aria-disabled={state !== "free"}
                  title={label}
                  aria-label={label}
                  onFocus={() => setFocus({ day: dayIndex, hour: h })}
                  onClick={() => {
                    if (state === "free") onPick(cell.start);
                  }}
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

export default memo(WeekCalendar);

export function WeekCalendarSkeleton() {
  return (
    <div className="week-wrap" aria-hidden="true">
      <div className="week-skeleton">
        <div className="wk-corner" />
        {DAYS.map((d) => (
          <div key={d} className="wk-day">
            <Skeleton width="70%" />
          </div>
        ))}
        {HOURS.map((h) => (
          <div key={h} className="wk-row">
            <div className="wk-hour">{hourLabel(h)}</div>
            {DAYS.map((d) => (
              <Skeleton key={d} shape="block" className="wk-cell-skeleton" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
