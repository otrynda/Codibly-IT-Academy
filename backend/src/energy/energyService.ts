import { fetchGeneration } from "./carbonIntensityClient.js";
import { averageCleanShare, averageMix, intervalsForDay, DAY_MS, round, findBestWindow } from "./energyCalculations.js";

function startOfTodayUtc(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

function formatDate(date: Date): string {
  return date.toISOString().slice(0, 16) + "Z";
}

export async function getEnergyMix() {
  const today = startOfTodayUtc();
  const from = formatDate(today);
  const to = formatDate(new Date(today.getTime() + 3 * DAY_MS));
  const intervals = await fetchGeneration(from, to);

  const days = [];
  for (let i = 0; i < 3; i++) {
    const dayStart = formatDate(new Date(today.getTime() + i * DAY_MS));
    const dayIntervals = intervalsForDay(intervals, dayStart);
    days.push({
      date: dayStart.slice(0, 10),
      mix: averageMix(dayIntervals),
      cleanEnergyPercent: dayIntervals.length > 0 ? round(averageCleanShare(dayIntervals)) : null,
    });
  }
  return days;
}

const HALF_HOUR_MS = 30 * 60 * 1000;

export async function getBestWindow(hours: number) {
  const fromMs = Math.ceil(Date.now() / HALF_HOUR_MS) * HALF_HOUR_MS;
  const from = formatDate(new Date(fromMs));
  const to = formatDate(new Date(fromMs + 2 * DAY_MS));  
  const intervals = await fetchGeneration(from, to);
  return findBestWindow(intervals, hours);
}