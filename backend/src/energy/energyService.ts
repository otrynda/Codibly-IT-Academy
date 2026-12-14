import { HALF_HOUR_MS, DAY_MS } from "../core/constants.js";
import { fetchGeneration } from "./carbonIntensityClient.js";
import { averageCleanShare, averageMix, findBestWindow, intervalsForDay, round } from "./energyCalculations.js";
import type { ChargingWindow, DayMix } from "./types.js";
import { addDays, ukDate, ukMidnight } from "./ukTime.js";

const MIX_DAYS = 3;
const BEST_WINDOW_SEARCH_MS = 2 * DAY_MS;

function formatApiDate(ms: number): string {
  return new Date(ms).toISOString().slice(0, 16) + "Z";
}

export async function getEnergyMix(): Promise<DayMix[]> {
  const today = ukDate(Date.now());
  const dates = Array.from({ length: MIX_DAYS + 1 }, (_, i) => addDays(today, i));
  const boundaries = dates.map(ukMidnight);

  const intervals = await fetchGeneration(formatApiDate(boundaries[0]), formatApiDate(boundaries[MIX_DAYS]));

  return dates.slice(0, MIX_DAYS).map((date, i) => {
    const dayIntervals = intervalsForDay(intervals, boundaries[i], boundaries[i + 1]);
    return {
      date,
      mix: averageMix(dayIntervals),
      cleanEnergyPercent: dayIntervals.length > 0 ? round(averageCleanShare(dayIntervals)) : null,
    };
  });
}

export async function getBestWindow(hours: number): Promise<ChargingWindow | null> {
  const fromMs = Math.ceil(Date.now() / HALF_HOUR_MS) * HALF_HOUR_MS;
  const intervals = await fetchGeneration(formatApiDate(fromMs), formatApiDate(fromMs + BEST_WINDOW_SEARCH_MS));
  return findBestWindow(intervals, hours);
}
