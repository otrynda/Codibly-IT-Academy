export interface FuelShare {
  fuel: string;
  perc: number;
}

export interface DayMix {
  date: string;
  mix: FuelShare[];
  cleanEnergyPercent: number | null;
}

export interface ChargingWindow {
  start: string;
  end: string;
  cleanEnergyPercent: number;
}

export interface Charger {
  id: number;
  name: string;
  location: string;
  powerKw: number;
  lat: number | null;
  lng: number | null;
}

export interface BusySlot {
  chargerId: number;
  startsAt: string;
  endsAt: string;
  isMine: boolean;
}

export interface Reservation {
  id: number;
  chargerId: number;
  chargerName?: string;
  startsAt: string;
  endsAt: string;
}

export interface NewReservationRequest {
  chargerId: number;
  startsAt: string;
  durationHours: number;
}

export type ErrorCode =
  | "INVALID_HOURS"
  | "NOT_ENOUGH_DATA"
  | "UPSTREAM_ERROR"
  | "MISSING_CLIENT_ID"
  | "INVALID_CLIENT_ID"
  | "INVALID_RESERVATION"
  | "INVALID_ID"
  | "START_IN_PAST"
  | "START_TOO_FAR"
  | "START_NOT_ALIGNED"
  | "SLOT_TAKEN"
  | "RESERVATION_LIMIT"
  | "CHARGER_NOT_FOUND"
  | "RESERVATION_NOT_FOUND"
  | "INVALID_JSON"
  | "RATE_LIMITED"
  | "DATABASE_UNAVAILABLE"
  | "NOT_FOUND"
  | "INTERNAL";

export interface ApiErrorBody {
  error: string;
  code: ErrorCode;
}
