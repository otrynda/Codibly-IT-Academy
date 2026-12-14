// Adres backendu: z .env (lokalnie) albo z ustawień Netlify (produkcja)
const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

// Każda przeglądarka dostaje swój losowy identyfikator i trzyma go w localStorage.
// Dzięki niemu backend wie, które rezerwacje są "moje".
function getClientId(): string {
  let id = localStorage.getItem("clientId");
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem("clientId", id);
  }
  return id;
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

// Wspólna funkcja do wszystkich zapytań: dokleja adres, nagłówki i sprawdza błędy
async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      "X-Client-Id": getClientId(),
      ...options.headers,
    },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(res.status, body.error ?? `HTTP ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

// ---------- Energia ----------
export type FuelShare = { fuel: string; perc: number };
export type DayMix = { date: string; mix: FuelShare[]; cleanEnergyPercent: number | null };
export type ChargingWindow = { start: string; end: string; cleanEnergyPercent: number };

export const getEnergyMix = () => request<DayMix[]>("/api/energy/mix");
export const getBestWindow = (hours: number) =>
  request<ChargingWindow>(`/api/energy/best-window?hours=${hours}`);

// ---------- Ładowarki i rezerwacje ----------
export type Charger = { id: number; name: string; location: string; powerKw: number };
export type BusySlot = { chargerId: number; startsAt: string; endsAt: string };
export type Reservation = { id: number; chargerId: number; startsAt: string; endsAt: string };

export const getChargers = () => request<Charger[]>("/api/chargers");
export const getBusySlots = () => request<BusySlot[]>("/api/busy-slots");
export const getMyReservations = () => request<Reservation[]>("/api/reservations");

export const createReservation = (chargerId: number, startsAt: string, durationHours: number) =>
  request<Reservation>("/api/reservations", {
    method: "POST",
    body: JSON.stringify({ chargerId, startsAt, durationHours }),
  });

export const deleteReservation = (id: number) =>
  request<void>(`/api/reservations/${id}`, { method: "DELETE" });
