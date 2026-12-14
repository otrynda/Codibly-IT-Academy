import {
  DAY_MS,
  HOUR_MS,
  MAX_CHARGING_HOURS,
  MAX_RESERVATION_DAYS_AHEAD,
  MIN_CHARGING_HOURS,
  RESERVATION_SLOT_MS,
} from "../core/constants.js";
import { HttpError } from "../core/errors.js";

export interface ReservationInput {
  chargerId: number;
  start: Date;
  end: Date;
}

export function parseReservationInput(body: unknown, now: number = Date.now()): ReservationInput {
  const { chargerId, startsAt, durationHours } = (body ?? {}) as Record<string, unknown>;

  const startMs = typeof startsAt === "string" ? Date.parse(startsAt) : NaN;
  if (
    typeof chargerId !== "number" ||
    !Number.isInteger(chargerId) ||
    chargerId <= 0 ||
    Number.isNaN(startMs) ||
    typeof durationHours !== "number" ||
    !Number.isInteger(durationHours) ||
    durationHours < MIN_CHARGING_HOURS ||
    durationHours > MAX_CHARGING_HOURS
  ) {
    throw new HttpError(
      400,
      "INVALID_RESERVATION",
      `Send { chargerId: positive integer, startsAt: ISO date, durationHours: ${MIN_CHARGING_HOURS}-${MAX_CHARGING_HOURS} }`,
    );
  }
  if (startMs % RESERVATION_SLOT_MS !== 0) {
    throw new HttpError(400, "START_NOT_ALIGNED", "Reservation must start on a full hour or half hour");
  }
  if (startMs < now) {
    throw new HttpError(400, "START_IN_PAST", "Reservation must be in the future");
  }
  if (startMs > now + MAX_RESERVATION_DAYS_AHEAD * DAY_MS) {
    throw new HttpError(400, "START_TOO_FAR", `Reservation can start at most ${MAX_RESERVATION_DAYS_AHEAD} days ahead`);
  }

  return {
    chargerId,
    start: new Date(startMs),
    end: new Date(startMs + durationHours * HOUR_MS),
  };
}

export function parseReservationId(value: string): number {
  const id = /^\d+$/.test(value) ? Number(value) : NaN;
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new HttpError(400, "INVALID_ID", "Reservation id must be a positive integer");
  }
  return id;
}
