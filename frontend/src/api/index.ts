import type {
  BusySlot,
  Charger,
  ChargingWindow,
  DayMix,
  NewReservationRequest,
  Reservation,
} from "../../../shared/api-types";
import { request } from "./client";

export type {
  BusySlot,
  Charger,
  ChargingWindow,
  DayMix,
  ErrorCode,
  FuelShare,
  Reservation,
} from "../../../shared/api-types";
export { ApiError } from "./client";

export const getEnergyMix = (signal?: AbortSignal) => request<DayMix[]>("/api/energy/mix", { signal });
export const getBestWindow = (hours: number) => request<ChargingWindow>(`/api/energy/best-window?hours=${hours}`);

export const getChargers = (signal?: AbortSignal) => request<Charger[]>("/api/chargers", { signal });
export const getBusySlots = (signal?: AbortSignal) => request<BusySlot[]>("/api/busy-slots", { signal });
export const getMyReservations = (signal?: AbortSignal) => request<Reservation[]>("/api/reservations", { signal });

export const createReservation = (chargerId: number, startsAt: string, durationHours: number) =>
  request<Reservation>("/api/reservations", {
    method: "POST",
    body: JSON.stringify({ chargerId, startsAt, durationHours } satisfies NewReservationRequest),
  });

export const deleteReservation = (id: number) => request<void>(`/api/reservations/${id}`, { method: "DELETE" });

export function chargerPosition(charger: Charger): [number, number] | null {
  return charger.lat !== null && charger.lng !== null ? [charger.lat, charger.lng] : null;
}
