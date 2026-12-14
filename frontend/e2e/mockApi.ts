import type { Page, Route } from "@playwright/test";
import type {
  ApiErrorBody,
  Charger,
  ChargingWindow,
  DayMix,
  NewReservationRequest,
  Reservation,
} from "../../shared/api-types";

const HOUR_MS = 3_600_000;

export const CHARGERS: Charger[] = [
  { id: 1, name: "LDN-01", location: "London, King's Cross", powerKw: 50, lat: 51.5308, lng: -0.1238 },
  { id: 2, name: "MAN-01", location: "Manchester, Piccadilly", powerKw: 22, lat: 53.4774, lng: -2.2309 },
  { id: 6, name: "LDS-01", location: "Leeds, Station", powerKw: 22, lat: 53.795, lng: -1.5476 },
];

export const GEOCODED_ADDRESS = { lat: "53.7997", lon: "-1.5492" };

function ukDate(offsetDays: number): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(Date.now() + offsetDays * 24 * HOUR_MS);
}

export const ENERGY_MIX: DayMix[] = [
  { date: ukDate(0), cleanEnergyPercent: 62.5, mix: mix(45, 20) },
  { date: ukDate(1), cleanEnergyPercent: 71.2, mix: mix(55, 15) },
  { date: ukDate(2), cleanEnergyPercent: 58.0, mix: mix(40, 30) },
];

function mix(wind: number, gas: number) {
  return [
    { fuel: "wind", perc: wind },
    { fuel: "nuclear", perc: 15 },
    { fuel: "gas", perc: gas },
    { fuel: "solar", perc: 100 - wind - 15 - gas },
  ];
}

export function cleanestWindow(): ChargingWindow {
  const start = Math.ceil(Date.now() / HOUR_MS) * HOUR_MS + 4 * HOUR_MS + HOUR_MS / 2;
  return {
    start: new Date(start).toISOString(),
    end: new Date(start + 3 * HOUR_MS).toISOString(),
    cleanEnergyPercent: 81.3,
  };
}

type Options = {
  createError?: { status: number; body: ApiErrorBody };
  holdGetsUntil?: Promise<unknown>;
};

export type ApiState = { reservations: Reservation[]; created: NewReservationRequest[] };

export async function mockApi(page: Page, options: Options = {}): Promise<ApiState> {
  const state: ApiState = { reservations: [], created: [] };
  let nextId = 1;

  await page.route(/tile\.openstreetmap\.org/, (route) => route.abort());
  await page.route(/nominatim\.openstreetmap\.org/, (route) =>
    route.fulfill({ json: [GEOCODED_ADDRESS], headers: { "Access-Control-Allow-Origin": "*" } }),
  );

  await page.route("**/api/**", async (route: Route) => {
    const request = route.request();
    const { pathname } = new URL(request.url());
    const method = request.method();
    if (method === "GET" && options.holdGetsUntil) await options.holdGetsUntil;

    if (method === "GET" && pathname === "/api/energy/mix") return route.fulfill({ json: ENERGY_MIX });
    if (method === "GET" && pathname === "/api/energy/best-window") return route.fulfill({ json: cleanestWindow() });
    if (method === "GET" && pathname === "/api/chargers") return route.fulfill({ json: CHARGERS });
    if (method === "GET" && pathname === "/api/busy-slots") {
      return route.fulfill({
        json: state.reservations.map((r) => ({
          chargerId: r.chargerId,
          startsAt: r.startsAt,
          endsAt: r.endsAt,
          isMine: true,
        })),
      });
    }
    if (method === "GET" && pathname === "/api/reservations") return route.fulfill({ json: state.reservations });

    if (method === "POST" && pathname === "/api/reservations") {
      const body = request.postDataJSON() as NewReservationRequest;
      state.created.push(body);
      if (options.createError) {
        return route.fulfill({ status: options.createError.status, json: options.createError.body });
      }
      const reservation: Reservation = {
        id: nextId++,
        chargerId: body.chargerId,
        startsAt: body.startsAt,
        endsAt: new Date(Date.parse(body.startsAt) + body.durationHours * HOUR_MS).toISOString(),
      };
      state.reservations.push(reservation);
      return route.fulfill({ status: 201, json: reservation });
    }

    const deleteMatch = pathname.match(/^\/api\/reservations\/(\d+)$/);
    if (method === "DELETE" && deleteMatch) {
      state.reservations = state.reservations.filter((r) => r.id !== Number(deleteMatch[1]));
      return route.fulfill({ status: 204 });
    }

    return route.fulfill({ status: 404, json: { error: `Not mocked: ${method} ${pathname}`, code: "NOT_FOUND" } });
  });

  return state;
}
