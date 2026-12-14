import { HOUR_MS } from "./constants";

export const UK_TZ = "Europe/London";

const partsFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: UK_TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function ukParts(ms: number) {
  const p: Record<string, number> = {};
  for (const { type, value } of partsFmt.formatToParts(new Date(ms))) {
    if (type !== "literal") p[type] = Number(value);
  }
  return { y: p.year, m: p.month, d: p.day, h: p.hour, min: p.minute };
}

function offsetAt(ms: number): number {
  const p = ukParts(ms);
  return Date.UTC(p.y, p.m - 1, p.d, p.h, p.min) - Math.floor(ms / 60_000) * 60_000;
}

export function ukToUtc(y: number, m: number, d: number, h = 0, min = 0): number {
  const guess = Date.UTC(y, m - 1, d, h, min);
  const first = guess - offsetAt(guess);
  return guess - offsetAt(first);
}

const pad = (n: number) => String(n).padStart(2, "0");

export function toUkInput(ms: number): string {
  const p = ukParts(ms);
  return `${p.y}-${pad(p.m)}-${pad(p.d)}T${pad(p.h)}:${pad(p.min)}`;
}

export function fromUkInput(value: string): number {
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (!m) return NaN;
  return ukToUtc(+m[1], +m[2], +m[3], +m[4], +m[5]);
}

export function ukDayStarts(count: number, nowMs: number = Date.now()): number[] {
  const today = ukParts(nowMs);
  return Array.from({ length: count }, (_, i) => ukToUtc(today.y, today.m, today.d + i));
}

export function ukHourOfDay(dayStartMs: number, hour: number): number {
  const p = ukParts(dayStartMs + 12 * HOUR_MS);
  return ukToUtc(p.y, p.m, p.d, hour);
}
