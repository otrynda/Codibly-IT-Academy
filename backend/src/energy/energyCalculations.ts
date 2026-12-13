import type { GenerationInterval } from "./types.js";

const CLEAN_FUELS = ["biomass", "nuclear", "hydro", "wind", "solar"];

export function cleanShare(interval: GenerationInterval): number {
    let sum = 0;
    for (const fuelItem of interval.generationmix) {
        if (CLEAN_FUELS.includes(fuelItem.fuel)) {
            sum += fuelItem.perc
        }
     }
    return sum;
}
