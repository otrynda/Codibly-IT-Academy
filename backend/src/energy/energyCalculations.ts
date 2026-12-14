import { HALF_HOUR_MS, HOUR_MS } from "../core/constants.js";
import type { ChargingWindow, FuelShare, GenerationInterval } from "./types.js";

const CLEAN_FUELS = new Set(["biomass", "nuclear", "hydro", "wind", "solar"]);

export function round(value: number): number {
  return Math.round(value * 10) / 10;
}

export function cleanShare(interval: GenerationInterval): number {
  let total = 0;
  for (const fuelItem of interval.generationmix) {
    if (CLEAN_FUELS.has(fuelItem.fuel)) {
      total += fuelItem.perc;
    }
  }
  return total;
}

export function averageCleanShare(intervals: GenerationInterval[]): number {
  if (intervals.length === 0) {
    return 0;
  }
  let totalCleanShare = 0;
  for (const interval of intervals) {
    totalCleanShare += cleanShare(interval);
  }
  return totalCleanShare / intervals.length;
}

export function intervalsForDay(
  intervals: GenerationInterval[],
  dayStart: number,
  dayEnd: number,
): GenerationInterval[] {
  return intervals.filter((interval) => {
    const time = Date.parse(interval.from);
    return time >= dayStart && time < dayEnd;
  });
}

export function averageMix(intervals: GenerationInterval[]): FuelShare[] {
  if (intervals.length === 0) {
    return [];
  }
  const totals: Record<string, number> = {};
  for (const interval of intervals) {
    for (const item of interval.generationmix) {
      totals[item.fuel] = (totals[item.fuel] ?? 0) + item.perc;
    }
  }
  return Object.entries(totals)
    .map(([fuel, total]) => ({ fuel, perc: round(total / intervals.length) }))
    .sort((a, b) => b.perc - a.perc);
}

function isContinuous(previous: GenerationInterval, next: GenerationInterval): boolean {
  return Date.parse(next.from) === Date.parse(previous.to);
}

export function findBestWindow(intervals: GenerationInterval[], hours: number): ChargingWindow | null {
  const size = (hours * HOUR_MS) / HALF_HOUR_MS;
  let best: { index: number; sum: number } | null = null;

  for (let i = 0; i + size <= intervals.length; i++) {
    let sum = cleanShare(intervals[i]);
    let continuous = true;
    for (let j = i + 1; j < i + size; j++) {
      if (!isContinuous(intervals[j - 1], intervals[j])) {
        continuous = false;
        break;
      }
      sum += cleanShare(intervals[j]);
    }
    if (continuous && (best === null || sum > best.sum)) {
      best = { index: i, sum };
    }
  }

  if (best === null) {
    return null;
  }
  return {
    start: intervals[best.index].from,
    end: intervals[best.index + size - 1].to,
    cleanEnergyPercent: round(best.sum / size),
  };
}
