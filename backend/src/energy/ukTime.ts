import { DAY_MS, UK_TIME_ZONE } from "../core/constants.js";

const ukDateFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: UK_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const ukOffsetFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: UK_TIME_ZONE,
  timeZoneName: "longOffset",
});

export function ukDate(ms: number): string {
  return ukDateFormat.format(new Date(ms));
}

function ukOffsetMs(ms: number): number {
  const name = ukOffsetFormat.formatToParts(new Date(ms)).find((part) => part.type === "timeZoneName")?.value ?? "";
  const match = name.match(/GMT([+-])(\d{2}):(\d{2})/);
  if (!match) {
    return 0;
  }
  const sign = match[1] === "-" ? -1 : 1;
  return sign * (Number(match[2]) * 60 + Number(match[3])) * 60 * 1000;
}

export function ukMidnight(date: string): number {
  const utcMidnight = Date.parse(`${date}T00:00:00Z`);
  return utcMidnight - ukOffsetMs(utcMidnight - DAY_MS / 2);
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T12:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}
