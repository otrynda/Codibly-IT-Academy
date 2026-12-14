import type { FuelShare } from "../../../shared/api-types.js";

export type { ChargingWindow, DayMix, FuelShare } from "../../../shared/api-types.js";

export interface GenerationInterval {
  from: string;
  to: string;
  generationmix: FuelShare[];
}
