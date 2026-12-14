import { Router } from "express";
import { config } from "../core/config.js";
import { MAX_CHARGING_HOURS, MIN_CHARGING_HOURS } from "../core/constants.js";
import { HttpError } from "../core/errors.js";
import { getBestWindow, getEnergyMix } from "./energyService.js";

export const energyRouter = Router();

function upstreamError(error: unknown): HttpError {
  if (!config.isTest) {
    console.error("[energy] Carbon Intensity API request failed:", error);
  }
  return new HttpError(502, "UPSTREAM_ERROR", "Energy data is temporarily unavailable");
}

energyRouter.get("/energy/mix", async (_req, res) => {
  try {
    res.json(await getEnergyMix());
  } catch (error) {
    throw upstreamError(error);
  }
});

energyRouter.get("/energy/best-window", async (req, res) => {
  const hours = Number(req.query.hours);
  if (!Number.isInteger(hours) || hours < MIN_CHARGING_HOURS || hours > MAX_CHARGING_HOURS) {
    throw new HttpError(
      400,
      "INVALID_HOURS",
      `hours must be an integer between ${MIN_CHARGING_HOURS} and ${MAX_CHARGING_HOURS}`,
    );
  }

  let window;
  try {
    window = await getBestWindow(hours);
  } catch (error) {
    throw upstreamError(error);
  }
  if (!window) {
    throw new HttpError(404, "NOT_ENOUGH_DATA", "Not enough forecast data");
  }
  res.json(window);
});
