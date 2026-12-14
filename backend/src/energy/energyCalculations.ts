import type { GenerationInterval, FuelShare } from "./types.js";

const CLEAN_FUELS = ["biomass", "nuclear", "hydro", "wind", "solar"];
export const DAY_MS = 24 * 60 * 60 * 1000;

export function round(value: number): number {
    return Math.round(value * 10) / 10;
}

export function cleanShare(interval: GenerationInterval): number {
    let total = 0;
    for (const fuelItem of interval.generationmix) {
        if (CLEAN_FUELS.includes(fuelItem.fuel)) {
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

export function intervalsForDay(intervals: GenerationInterval[], dayStart: string): GenerationInterval[] {
    const start = new Date(dayStart).getTime();
    const end = start + DAY_MS;
    return intervals.filter((interval) => {
        const time = new Date(interval.from).getTime();
        return time >= start && time < end;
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


// Szuka najczystszego okna: hours godzin = hours * 2 półgodzin pod rząd
export function findBestWindow(intervals: GenerationInterval[], hours: number) {
  const size = hours * 2;
  if (intervals.length < size) {
    return null;                                   
  }
  let bestIndex = 0;
  let bestSum = -1;
  for (let i = 0; i + size <= intervals.length; i++) {   
    let sum = 0;
    for (let j = i; j < i + size; j++) {                 
      sum += cleanShare(intervals[j]);
    }
    if (sum > bestSum) {                                 
      bestSum = sum;
      bestIndex = i;
    }
  }
  return {
    start: intervals[bestIndex].from,
    end: intervals[bestIndex + size - 1].to,
    cleanEnergyPercent: round(bestSum / size),
  };
}