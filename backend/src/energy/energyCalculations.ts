import type { GenerationInterval } from "./types.js";

const CLEAN_FUELS = ["biomass", "nuclear", "hydro", "wind", "solar"];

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