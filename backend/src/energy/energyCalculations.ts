import type { GenerationInterval } from "./types.js";

const CLEAN_FUELS = ["biomass", "nuclear", "hydro", "wind", "solar"];
const DAY_MS = 24 * 60 * 60 * 1000;

export function cleanShare(interval: GenerationInterval): number {
    let total = 0;
    for (const fuelItem of interval.generationmix) {
        if (CLEAN_FUELS.includes(fuelItem.fuel)) {
            total += fuelItem.perc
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
        totalCleanShare += cleanShare(interval)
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
